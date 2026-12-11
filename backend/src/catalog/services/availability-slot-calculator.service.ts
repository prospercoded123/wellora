import { Inject, Injectable } from '@nestjs/common';
import { and, eq, gt, or } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import {
  availabilityRule,
  availabilityException,
  practitionerProfile,
} from '../catalog.schema';
import { booking } from '../../bookings/booking.schema';
import { DRIZZLE_DATABASE } from '../../database/database.constants';
import type { databaseSchema } from '../../database/database.schema';

export type AvailabilityRuleRow = typeof availabilityRule.$inferSelect;
export type AvailabilityExceptionRow =
  typeof availabilityException.$inferSelect;
export type BookingRow = typeof booking.$inferSelect;

export type NextAvailableSlot = {
  startsAt: string; // ISO datetime string
  endsAt: string; // ISO datetime string
};

/**
 * Service for calculating the next available slot for a practitioner
 * Takes into account availability rules, exceptions, and existing bookings
 */
@Injectable()
export class AvailabilitySlotCalculatorService {
  constructor(
    @Inject(DRIZZLE_DATABASE)
    private db: NodePgDatabase<typeof databaseSchema>,
  ) {}

  /**
   * Find the next available slot for a practitioner
   * @param practitionerId The practitioner's ID
   * @param durationMinutes The required session duration in minutes
   * @param fromDate The start date to search from (defaults to now)
   * @returns The next available slot or null if no availability found
   */
  async findNextAvailableSlot(
    practitionerId: string,
    durationMinutes: number,
    fromDate: Date = new Date(),
  ): Promise<NextAvailableSlot | null> {
    // 1. Get active availability rules for the practitioner
    const rules = await this.getAvailabilityRules(practitionerId);
    if (rules.length === 0) {
      return null;
    }

    // 2. Get active bookings for conflict checking
    const bookings = await this.getExistingBookings(practitionerId, fromDate);

    // 3. Get active exceptions (blocks) for conflict checking
    const exceptions = await this.getAvailabilityExceptions(
      practitionerId,
      fromDate,
    );

    // 4. Get the practitioner's timezone for slot generation
    const practitionerProfileData =
      await this.getPractitionerProfile(practitionerId);
    if (!practitionerProfileData) {
      return null;
    }
    const timezone = practitionerProfileData.timezone;

    // 5. Generate potential slots and find the next available one
    const searchEndTime = new Date(
      fromDate.getTime() + 30 * 24 * 60 * 60 * 1000,
    ); // 30 days out

    for (
      let currentTime = new Date(fromDate);
      currentTime <= searchEndTime;
      currentTime = new Date(currentTime.getTime() + 60 * 60 * 1000) // 1 hour increments
    ) {
      const slot = this.tryFindSlotInRules(
        rules,
        currentTime,
        durationMinutes,
        timezone,
        exceptions,
        bookings,
      );

      if (slot) {
        return {
          startsAt: slot.startsAt.toISOString(),
          endsAt: slot.endsAt.toISOString(),
        };
      }
    }

    return null;
  }

  private async getAvailabilityRules(
    practitionerId: string,
  ): Promise<AvailabilityRuleRow[]> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return await this.db
      .select()
      .from(availabilityRule)
      .where(
        and(
          eq(availabilityRule.practitionerId, practitionerId),
          eq(availabilityRule.active, true),
          gt(availabilityRule.effectiveFrom, today.toISOString()),
        ),
      )
      .orderBy(availabilityRule.weekday, availabilityRule.startLocal);
  }

  private async getExistingBookings(
    practitionerId: string,
    fromDate: Date,
  ): Promise<BookingRow[]> {
    return await this.db
      .select()
      .from(booking)
      .where(
        and(
          eq(booking.practitionerId, practitionerId),
          gt(booking.startsAt, fromDate),
          or(
            eq(booking.status, 'confirmed'),
            eq(booking.status, 'awaiting_payment'),
            eq(booking.status, 'held'),
          ),
        ),
      );
  }

  private async getAvailabilityExceptions(
    practitionerId: string,
    fromDate: Date,
  ): Promise<AvailabilityExceptionRow[]> {
    return await this.db
      .select()
      .from(availabilityException)
      .where(
        and(
          eq(availabilityException.practitionerId, practitionerId),
          gt(availabilityException.startsAt, fromDate),
        ),
      )
      .orderBy(availabilityException.startsAt);
  }

  private async getPractitionerProfile(practitionerId: string): Promise<{
    timezone: string;
  } | null> {
    const [profile] = await this.db
      .select({
        timezone: practitionerProfile.timezone,
      })
      .from(practitionerProfile)
      .where(eq(practitionerProfile.id, practitionerId))
      .limit(1);

    return profile || null;
  }

  /**
   * Check if a time range falls within blocked periods (exceptions with kind='block')
   */
  private isBlocked(
    slotStart: Date,
    slotEnd: Date,
    exceptions: AvailabilityExceptionRow[],
  ): boolean {
    for (const exception of exceptions) {
      if (exception.kind !== 'block') continue;

      const exceptionStart = new Date(exception.startsAt);
      const exceptionEnd = new Date(exception.endsAt);

      // Check for overlap
      if (slotStart < exceptionEnd && slotEnd > exceptionStart) {
        return true;
      }
    }
    return false;
  }

  /**
   * Check if a time range conflicts with existing bookings
   */
  private hasBookingConflict(
    slotStart: Date,
    slotEnd: Date,
    bookings: BookingRow[],
  ): boolean {
    for (const booking of bookings) {
      const bookingStart = new Date(booking.startsAt);
      const bookingEnd = new Date(booking.endsAt);

      // Check for overlap
      if (slotStart < bookingEnd && slotEnd > bookingStart) {
        return true;
      }
    }
    return false;
  }

  /**
   * Try to find an available slot in the rules starting from a given time
   */
  private tryFindSlotInRules(
    rules: AvailabilityRuleRow[],
    startTime: Date,
    durationMinutes: number,
    timezone: string,
    exceptions: AvailabilityExceptionRow[],
    bookings: BookingRow[],
  ): { startsAt: Date; endsAt: Date } | null {
    // Determine which date we should use
    // For proper timezone handling, we convert local time rules to UTC
    const weekday = startTime.getDay(); // 0 = Sunday, 1 = Monday, etc.

    // Find applicable rules for this weekday
    const applicableRules = rules.filter(
      (rule) => rule.weekday === weekday && rule.active,
    );

    if (applicableRules.length === 0) {
      return null;
    }

    // Check each rule that applies to this weekday
    for (const rule of applicableRules) {
      const ruleStart = this.timeToMinutes(rule.startLocal);
      const ruleEnd = this.timeToMinutes(rule.endLocal);
      const slotEndMinutes = ruleStart + durationMinutes;

      // Check if we have enough time before the rule ends
      if (slotEndMinutes > ruleEnd) {
        continue; // Not enough time available
      }

      // Create the slot in local time, then convert to UTC
      const slot = this.createSlotFromTime(
        startTime,
        ruleStart,
        durationMinutes,
        timezone,
        rule.effectiveFrom,
      );

      if (!slot) continue;

      // Check for blocks
      if (this.isBlocked(slot.startsAt, slot.endsAt, exceptions)) {
        continue;
      }

      // Check for booking conflicts
      if (this.hasBookingConflict(slot.startsAt, slot.endsAt, bookings)) {
        continue;
      }

      // Check if slot is in the future
      if (slot.startsAt <= new Date()) {
        continue;
      }

      return slot;
    }

    return null;
  }

  /**
   * Convert a time string (HH:MM) to minutes since midnight
   */
  private timeToMinutes(timeStr: string): number {
    const [hours, minutes] = timeStr.split(':').map(Number);
    return hours * 60 + minutes;
  }

  /**
   * Convert minutes to time string
   */
  private minutesToTime(minutes: number): string {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
  }

  /**
   * Create a slot by combining date from reference date with time from rule
   * Handles timezone conversion from local time to UTC
   */
  private createSlotFromTime(
    referenceDate: Date,
    localStartMinutes: number,
    durationMinutes: number,
    timezone: string,
    effectiveFrom: string,
  ): { startsAt: Date; endsAt: Date } | null {
    // Parse the effectiveFrom date
    const effectiveDate = new Date(effectiveFrom);

    // Determine which date we should use
    let targetDate = new Date(referenceDate);

    // If effectiveFrom is in the future, use that date
    if (effectiveDate > targetDate) {
      targetDate = new Date(effectiveDate);
      targetDate.setHours(0, 0, 0, 0);
    }

    // Create the slot in local time
    const startHour = Math.floor(localStartMinutes / 60);
    const startMinute = localStartMinutes % 60;

    // Set the local start time
    targetDate.setHours(startHour, startMinute, 0, 0);

    // Convert from local time to UTC using the timezone offset
    // The targetDate is currently in local time representation
    // We need to interpret it in the practitioner's timezone and convert to UTC
    const startsAt = this.localToUTC(targetDate, timezone);

    const endsAtMinutes = localStartMinutes + durationMinutes;
    const endDate = new Date(targetDate);
    const endHour = Math.floor(endsAtMinutes / 60);
    const endMinute = endsAtMinutes % 60;
    endDate.setHours(endHour, endMinute, 0, 0);
    const endsAt = this.localToUTC(endDate, timezone);

    return {
      startsAt,
      endsAt,
    };
  }

  /**
   * Convert a local time date to UTC based on timezone offset
   */
  private localToUTC(date: Date, timezone: string): Date {
    // Get the offset in minutes for the given timezone
    // We use the Intl API for timezone offset calculation
    const tzOffsetMinutes = this.getTimezoneOffsetMinutes(date, timezone);

    // Create a new date and adjust for the timezone offset
    const utcDate = new Date(date.getTime() - tzOffsetMinutes * 60 * 1000);
    return utcDate;
  }

  /**
   * Get timezone offset in minutes for a given timezone at a specific date
   */
  private getTimezoneOffsetMinutes(date: Date, timezone: string): number {
    // Use Intl API to get timezone offset
    // The offset is the difference between UTC and local time in minutes
    const utcDate = new Date(date.toISOString());

    // Create a date in the target timezone
    const tzDate = new Date(
      date.toLocaleString('en-US', { timeZone: timezone }),
    );

    // Calculate the difference
    const offsetMs = tzDate.getTime() - utcDate.getTime();
    const offsetMinutes = offsetMs / (1000 * 60);

    return offsetMinutes;
  }
}
