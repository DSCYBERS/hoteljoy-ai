# Phase 17: Enterprise Deal Desk & Commercial Approvals
## Non-Standard Terms, Margin Protection & Multi-Stakeholder Workflows

### 1. Trigger Criteria for Deal Desk Escalation
An opportunity triggers an Enterprise Deal Desk review if any of the following apply:
1. **High Discount:** Blended quote discount exceeds 20%.
2. **High Contract Value:** Total Contract Value (TCV) > \$250,000 ARR.
3. **Custom SLA Commitments:** Customer demands 99.99% availability with financial penalty clauses.
4. **Custom Integrations:** Solution assessment identifies `REQUIRES_DEVELOPMENT` for proprietary PMS/POS hardware.
5. **Non-Standard Payment Terms:** Net-60 or Net-90 billing cycles.
6. **Partner Margin Conflicts:** Reseller commission exceeds standard schedule.

### 2. Deal Desk Voting Matrix
```typescript
interface DealDeskReview {
  reviewId: string;
  quoteId: string;
  opportunityId: string;
  requestedBy: string;
  justification: string;
  approvals: {
    financeApproved: boolean;
    financeReviewer?: string;
    legalApproved: boolean;
    legalReviewer?: string;
    engineeringApproved: boolean;
    engineeringReviewer?: string;
  };
  overallStatus: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CONDITIONAL';
  conditions?: string[];
  resolvedAt?: string;
}
```

### 3. Absolute Rule on Separation of Duties
No sales representative or sales manager may approve their own Deal Desk submission. AI agents are strictly prohibited from granting Deal Desk approvals.
