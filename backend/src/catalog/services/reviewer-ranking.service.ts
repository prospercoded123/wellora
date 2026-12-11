import { Injectable } from '@nestjs/common';
import { and, eq, inArray, sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { review } from '../../reviews/review.schema';
import type { databaseSchema } from '../../database/database.schema';

export type PractitionerRating = {
  averageRating: number | null;
  reviewCount: number;
  ratingSum: number;
};

export type RatingContribution = {
  practitionerId: string;
  ratingScore: number; // 0-20 points
  reviewCount: number;
};

/**
 * Service for aggregating and providing rating information for practitioners
 * Used for ranking in the practitioner directory
 */
@Injectable()
export class ReviewerRankingService {
  // Minimum number of reviews before rating is considered reliable
  private readonly MIN_REVIEWS_FOR_RATING = 2;

  // Weight cap for rating score (max 20 out of 100)
  private readonly MAX_RATING_SCORE = 20;

  constructor(private db: NodePgDatabase<typeof databaseSchema>) {}

  /**
   * Get aggregated rating for a single practitioner
   */
  async getPractitionerRating(
    practitionerId: string,
  ): Promise<PractitionerRating> {
    const [result] = await this.db
      .select({
        _avg: sql<number>`AVG(${review.rating})`,
        _sum: sql<number>`SUM(${review.rating})`,
        _count: sql<number>`COUNT(${review.id})`,
      })
      .from(review)
      .where(
        and(
          eq(review.practitionerId, practitionerId),
          eq(review.status, 'published'),
        ),
      );

    return {
      averageRating:
        result !== null && result._avg !== null ? Number(result._avg) : null,
      reviewCount: result !== null ? Number(result._count) : 0,
      ratingSum: result !== null ? Number(result._sum) : 0,
    };
  }

  /**
   * Get ratings for multiple practitioners (batch operation)
   */
  async getPractitionerRatings(
    practitionerIds: string[],
  ): Promise<Map<string, PractitionerRating>> {
    if (practitionerIds.length === 0) {
      return new Map();
    }

    const results = await this.db
      .select({
        practitionerId: review.practitionerId,
        avgRating: sql<number>`AVG(${review.rating})`,
        sumRating: sql<number>`SUM(${review.rating})`,
        count: sql<number>`COUNT(${review.id})`,
      })
      .from(review)
      .where(
        and(
          inArray(review.practitionerId, practitionerIds),
          eq(review.status, 'published'),
        ),
      )
      .groupBy(review.practitionerId);

    const ratingMap = new Map<string, PractitionerRating>();
    for (const row of results) {
      ratingMap.set(row.practitionerId, {
        averageRating: row.avgRating !== null ? Number(row.avgRating) : null,
        reviewCount: Number(row.count),
        ratingSum: row.sumRating !== null ? Number(row.sumRating) : 0,
      });
    }

    // Add entries for practitioners with no reviews
    for (const id of practitionerIds) {
      if (!ratingMap.has(id)) {
        ratingMap.set(id, {
          averageRating: null,
          reviewCount: 0,
          ratingSum: 0,
        });
      }
    }

    return ratingMap;
  }

  /**
   * Calculate the rating component score for a practitioner
   * Uses Bayesian-like average weighted by review count
   * Rating is on scale 1-10, converted to 0-20 points
   */
  calculateRatingScore(rating: PractitionerRating): number {
    if (!rating.averageRating || rating.reviewCount === 0) {
      // No reviews yet - give partial credit
      return this.MAX_RATING_SCORE / 2;
    }

    // For practitioners with few reviews, give partial weight
    let weightFactor = 1;
    if (rating.reviewCount < this.MIN_REVIEWS_FOR_RATING) {
      weightFactor = rating.reviewCount / this.MIN_REVIEWS_FOR_RATING;
    }

    // Convert 1-10 scale to 0-20 points
    const baseScore = (rating.averageRating / 10) * this.MAX_RATING_SCORE;
    const weightedScore = baseScore * weightFactor;

    return Math.round(weightedScore);
  }

  /**
   * Get rating contribution for ranking purposes
   * Returns how much rating should contribute to the overall score
   */
  getRatingContribution(
    practitionerId: string,
    rating: PractitionerRating,
  ): RatingContribution {
    const score = this.calculateRatingScore(rating);
    return {
      practitionerId,
      ratingScore: score,
      reviewCount: rating.reviewCount,
    };
  }
}
