/**
 * Phase 18: App Security Review & Publication Gate
 * Enforces independent technical and privacy reviews, blocks critical vulnerabilities,
 * and validates distinct certification tiers.
 */

import { AppManifest, appManifestEngine } from './app-manifest-engine.server';

export interface SecurityFinding {
  id: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  category: 'VULNERABILITY' | 'PERMISSIONS_OVERREACH' | 'INSECURE_ENDPOINT' | 'MISSING_PRIVACY_POLICY';
  description: string;
  isResolved: boolean;
}

export interface AppSubmissionReview {
  submissionId: string;
  appId: string;
  appVersion: string;
  publisherId: string;
  status: 'SUBMITTED' | 'UNDER_REVIEW' | 'CHANGES_REQUESTED' | 'APPROVED' | 'REJECTED';
  reviewerId?: string;
  findings: SecurityFinding[];
  certificationBadge?: 'INTERNAL_MARKETPLACE_REVIEW' | 'INDEPENDENT_SECURITY_ASSESSMENT' | 'OFFICIAL_PROVIDER_CERTIFICATION';
  reviewedAt?: string;
}

export class AppSecurityReviewGate {
  private reviews = new Map<string, AppSubmissionReview>(); // submissionId -> review

  public submitForReview(params: {
    submissionId: string;
    manifest: AppManifest;
  }): AppSubmissionReview {
    const findings: SecurityFinding[] = [];

    // 1. Mandatory Privacy Policy Check
    if (!params.manifest.privacyPolicyUrl || !params.manifest.privacyPolicyUrl.startsWith('https://')) {
      findings.push({
        id: 'find_missing_privacy',
        severity: 'CRITICAL',
        category: 'MISSING_PRIVACY_POLICY',
        description: 'Missing or non-HTTPS privacy policy URL violates marketplace compliance policy.',
        isResolved: false,
      });
    }

    // 2. High-Risk Scopes Overreach Check
    if (params.manifest.requestedScopes.includes('hotel.guest.profile.read') && params.manifest.appType !== 'GUEST_EXPERIENCE_EXTENSION') {
      findings.push({
        id: 'find_pii_overreach',
        severity: 'HIGH',
        category: 'PERMISSIONS_OVERREACH',
        description: 'Guest PII scope requested without corresponding guest experience application architecture.',
        isResolved: false,
      });
    }

    const review: AppSubmissionReview = {
      submissionId: params.submissionId,
      appId: params.manifest.appId,
      appVersion: params.manifest.appVersion,
      publisherId: params.manifest.publisherId,
      status: findings.some(f => f.severity === 'CRITICAL' || f.severity === 'HIGH') ? 'CHANGES_REQUESTED' : 'SUBMITTED',
      findings,
    };

    this.reviews.set(review.submissionId, review);
    return review;
  }

  public approveSubmission(params: {
    submissionId: string;
    reviewerId: string;
    reviewerPublisherId?: string; // To check conflict of interest
    certificationBadge?: 'INTERNAL_MARKETPLACE_REVIEW' | 'INDEPENDENT_SECURITY_ASSESSMENT' | 'OFFICIAL_PROVIDER_CERTIFICATION';
    hasVerifiedThirdPartyCertificate?: boolean;
  }): AppSubmissionReview {
    const review = this.reviews.get(params.submissionId);
    if (!review) throw new Error(`Submission ${params.submissionId} not found`);

    // 1. Conflict of Interest Guard: Publisher cannot approve own app
    if (params.reviewerPublisherId && params.reviewerPublisherId === review.publisherId) {
      throw new Error('Conflict of Interest Violation: Publisher cannot approve their own application submission');
    }

    // 2. Unresolved Critical/High Findings Guard
    const unresolvedCritical = review.findings.some(f => !f.isResolved && (f.severity === 'CRITICAL' || f.severity === 'HIGH'));
    if (unresolvedCritical) {
      throw new Error('Publication Gate Blocked: Cannot approve application with unresolved Critical or High security findings');
    }

    // 3. Certification Badge Validation
    if (params.certificationBadge === 'OFFICIAL_PROVIDER_CERTIFICATION' && !params.hasVerifiedThirdPartyCertificate) {
      throw new Error('Certification Misrepresentation: OFFICIAL_PROVIDER_CERTIFICATION badge requires verifiable provider certificate proof');
    }

    review.status = 'APPROVED';
    review.reviewerId = params.reviewerId;
    review.certificationBadge = params.certificationBadge ?? 'INTERNAL_MARKETPLACE_REVIEW';
    review.reviewedAt = new Date().toISOString();

    // Mark as published in manifest engine
    appManifestEngine.markVersionPublished(review.appId, review.appVersion);

    return review;
  }

  public getReview(submissionId: string): AppSubmissionReview | undefined {
    return this.reviews.get(submissionId);
  }

  public listReviews(): AppSubmissionReview[] {
    return Array.from(this.reviews.values());
  }

  public clear(): void {
    this.reviews.clear();
  }
}

export const appSecurityReviewGate = new AppSecurityReviewGate();
