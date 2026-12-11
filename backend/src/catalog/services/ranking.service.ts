import { Injectable } from '@nestjs/common';

export type LanguageMatch = {
  practitionerLangs: string[];
  clientLangs: string[];
  matchCount: number;
  matchPercentage: number;
};

export type AvailabilityMatch = {
  practitionerTimezone: string;
  clientWindowStart: string | null;
  clientWindowEnd: string | null;
  hasAvailability: boolean;
};

export type PractitionerScore = {
  practitionerId: string;
  languageScore: number;
  availabilityScore: number;
  feeScore: number;
  totalScore: number;
};

/**
 * Service for ranking practitioners based on client preferences
 * Score components:
 * - Language match (0-30 points): How well practitioner's languages match client's preferences
 * - Availability match (0-30 points): Whether practitioner is available in client's preferred time window
 * - Fee match (0-20 points): How affordable the practitioner is relative to client's budget
 * - Rating (0-20 points): Weighted average of reviews (to be implemented when reviews are available)
 */
@Injectable()
export class RankingService {
  private readonly LANGUAGE_MATCH_WEIGHT = 30;
  private readonly AVAILABILITY_MATCH_WEIGHT = 30;
  private readonly FEE_MATCH_WEIGHT = 20;
  private readonly RATING_WEIGHT = 20;

  /**
   * Calculate language match score
   * Higher score when practitioner speaks more of the client's preferred languages
   */
  calculateLanguageScore(
    practitionerLangs: string[],
    clientLangs: string[],
  ): number {
    if (!clientLangs || clientLangs.length === 0) {
      // No preference, give maximum score
      return this.LANGUAGE_MATCH_WEIGHT;
    }

    const matches = clientLangs.filter((lang) =>
      practitionerLangs.includes(lang),
    );
    const matchCount = matches.length;
    const matchPercentage = matchCount / clientLangs.length;

    return Math.round(matchPercentage * this.LANGUAGE_MATCH_WEIGHT);
  }

  /**
   * Calculate fee score based on client's budget preference
   * Higher score when practitioner's minimum fee is within or below client's budget
   */
  calculateFeeScore(
    practitionerMinFee: number,
    practitionerMaxFee: number,
    clientMinBudget?: number | null,
    clientMaxBudget?: number | null,
  ): number {
    if (!clientMinBudget && !clientMaxBudget) {
      // No budget preference, give maximum score
      return this.FEE_MATCH_WEIGHT;
    }

    const minBudget = clientMinBudget ?? 0;
    const maxBudget = clientMaxBudget ?? Infinity;

    // If practitioner's entire range is within budget
    if (practitionerMinFee >= minBudget && practitionerMaxFee <= maxBudget) {
      return this.FEE_MATCH_WEIGHT;
    }

    // If practitioner's minimum is above client's max budget
    if (practitionerMinFee > maxBudget) {
      return 0;
    }

    // Partial overlap - calculate overlap percentage
    const overlapMin = Math.max(practitionerMinFee, minBudget);
    const overlapMax = Math.min(practitionerMaxFee, maxBudget);
    const overlapRange = overlapMax - overlapMin;
    const practitionerRange = practitionerMaxFee - practitionerMinFee;

    if (practitionerRange === 0) {
      // Flat fee
      const withinBudget = overlapMin < overlapMax;
      return withinBudget ? this.FEE_MATCH_WEIGHT : 0;
    }

    const overlapPercentage = overlapRange / practitionerRange;
    return Math.round(overlapPercentage * this.FEE_MATCH_WEIGHT);
  }

  /**
   * Calculate rating score based on reviews
   * Uses simple average for now - can be enhanced with Bayesian average later
   * Rating is expected to be between 1-10
   */
  calculateRatingScore(ratingAvg?: number | null): number {
    // Rating on scale 1-10, convert to 0-20 scale
    if (ratingAvg === undefined || ratingAvg === null) {
      return this.RATING_WEIGHT / 2; // Give partial credit for no rating
    }

    return Math.round((ratingAvg / 10) * this.RATING_WEIGHT);
  }

  /**
   * Calculate overall score for a practitioner
   */
  calculateOverallScore(
    practitionerId: string,
    params: {
      practitionerLangs: string[];
      clientLangs: string[];
      practitionerServices: Array<{ feeKobo: number }>;
      clientMinBudget?: number | null;
      clientMaxBudget?: number | null;
      ratingAvg?: number | null;
    },
  ): PractitionerScore {
    const langScore = this.calculateLanguageScore(
      params.practitionerLangs,
      params.clientLangs,
    );

    const minFee = Math.min(
      ...params.practitionerServices.map((s) => s.feeKobo),
      0,
    );
    const maxFee = Math.max(
      ...params.practitionerServices.map((s) => s.feeKobo),
      0,
    );

    const feeScore = this.calculateFeeScore(
      minFee,
      maxFee,
      params.clientMinBudget,
      params.clientMaxBudget,
    );

    const ratingScore = this.calculateRatingScore(params.ratingAvg);

    // Availability score will be calculated separately based on time window filtering
    const availabilityScore =
      params.clientLangs.length > 0 ? this.AVAILABILITY_MATCH_WEIGHT : 0;

    const totalScore = langScore + feeScore + ratingScore + availabilityScore;

    return {
      practitionerId,
      languageScore: langScore,
      availabilityScore,
      feeScore,
      totalScore,
    };
  }

  /**
   * Get availability match result - checks if the availability window filtering should pass
   */
  checkAvailabilityWindow(
    practitionerTimezone: string,
    clientWindowStart?: string | null,
    clientWindowEnd?: string | null,
  ): boolean {
    // If no window specified, practitioner matches
    if (!clientWindowStart && !clientWindowEnd) {
      return true;
    }

    // Availability window filtering is done via nextAvailableSlot calculation
    // For now, we check if practitioner has any availability rules
    // This will be refined in the availability slot calculation
    return true; // Will be determined by hasAvailability flag
  }
}
