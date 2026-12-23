/**
 * AI Hotel OS — Phase 22: Global Hotel Development Execution & Pre-Opening OS
 * BIM, Design Revision Control, RFIs & Technical Submittals
 *
 * Implements drawing revisions with SHA-256 fingerprinting, automatic superseding of obsolete plans,
 * RFI design routing, and technical submittal evaluations.
 */

import { createHash } from 'crypto';

export type DesignDiscipline = 'ARCHITECTURAL' | 'STRUCTURAL' | 'MEP_MECHANICAL' | 'MEP_ELECTRICAL' | 'FIRE_PROTECTION' | 'INTERIOR_DESIGN';

export interface DesignDocumentRevision {
  documentId: string;
  projectId: string;
  drawingNumber: string;
  title: string;
  discipline: DesignDiscipline;
  revision: string; // e.g. "Rev A", "Rev 0", "Rev 1"
  status: 'ISSUED_FOR_REVIEW' | 'ISSUED_FOR_CONSTRUCTION' | 'SUPERSEDED' | 'AS_BUILT';
  fileHashSha256: string;
  isSuperseded: boolean;
  supersededBy?: string;
  publishedAt: string;
}

export interface RequestForInformation {
  rfiId: string;
  projectId: string;
  rfiNumber: string;
  subject: string;
  question: string;
  discipline: DesignDiscipline;
  drawingReference: string;
  submittedBy: string;
  response?: string;
  answeredBy?: string;
  answeredAt?: string;
  status: 'OPEN' | 'UNDER_REVIEW' | 'ANSWERED' | 'CLOSED';
}

export interface TechnicalSubmittal {
  submittalId: string;
  projectId: string;
  submittalNumber: string;
  title: string;
  specificationSection: string;
  contractorName: string;
  status: 'SUBMITTED' | 'UNDER_REVIEW' | 'APPROVED_FOR_SPECIFIED_USE' | 'REJECTED' | 'REVISE_AND_RESUBMIT';
  reviewedBy?: string;
  reviewComments?: string;
  reviewedAt?: string;
}

export class DesignAndBimService {
  private revisions = new Map<string, DesignDocumentRevision>(); // documentId -> revision
  private rfis = new Map<string, RequestForInformation>();
  private submittals = new Map<string, TechnicalSubmittal>();

  private computeHash(content: string): string {
    return createHash('sha256').update(content).digest('hex');
  }

  public publishRevision(params: {
    documentId?: string;
    projectId: string;
    drawingNumber: string;
    title: string;
    discipline: DesignDiscipline;
    revision: string;
    fileContent: string;
  }): DesignDocumentRevision {
    const fileHashSha256 = this.computeHash(params.fileContent);
    const documentId = params.documentId || `doc_${params.drawingNumber}_${params.revision}`;

    // Mark any existing revision with the same drawingNumber as SUPERSEDED
    for (const rev of this.revisions.values()) {
      if (rev.projectId === params.projectId && rev.drawingNumber === params.drawingNumber && !rev.isSuperseded) {
        rev.isSuperseded = true;
        rev.status = 'SUPERSEDED';
        rev.supersededBy = documentId;
      }
    }

    const docRev: DesignDocumentRevision = {
      documentId,
      projectId: params.projectId,
      drawingNumber: params.drawingNumber,
      title: params.title,
      discipline: params.discipline,
      revision: params.revision,
      status: 'ISSUED_FOR_CONSTRUCTION',
      fileHashSha256,
      isSuperseded: false,
      publishedAt: new Date().toISOString(),
    };

    this.revisions.set(documentId, docRev);
    return docRev;
  }

  public getRevision(documentId: string): DesignDocumentRevision | undefined {
    return this.revisions.get(documentId);
  }

  public listCurrentDrawings(projectId: string): DesignDocumentRevision[] {
    return Array.from(this.revisions.values()).filter(
      (r) => r.projectId === projectId && !r.isSuperseded
    );
  }

  public createRfi(params: {
    rfiId?: string;
    projectId: string;
    rfiNumber: string;
    subject: string;
    question: string;
    discipline: DesignDiscipline;
    drawingReference: string;
    submittedBy: string;
  }): RequestForInformation {
    const rfiId = params.rfiId || `rfi_${params.rfiNumber}`;
    const rfi: RequestForInformation = {
      rfiId,
      projectId: params.projectId,
      rfiNumber: params.rfiNumber,
      subject: params.subject,
      question: params.question,
      discipline: params.discipline,
      drawingReference: params.drawingReference,
      submittedBy: params.submittedBy,
      status: 'OPEN',
    };

    this.rfis.set(rfiId, rfi);
    return rfi;
  }

  public answerRfi(rfiId: string, response: string, answeredBy: string): RequestForInformation {
    const rfi = this.rfis.get(rfiId);
    if (!rfi) throw new Error(`RFI ${rfiId} not found`);

    rfi.response = response;
    rfi.answeredBy = answeredBy;
    rfi.answeredAt = new Date().toISOString();
    rfi.status = 'ANSWERED';
    return rfi;
  }

  public submitSubmittal(params: {
    submittalId?: string;
    projectId: string;
    submittalNumber: string;
    title: string;
    specificationSection: string;
    contractorName: string;
  }): TechnicalSubmittal {
    const submittalId = params.submittalId || `sub_${params.submittalNumber}`;
    const submittal: TechnicalSubmittal = {
      submittalId,
      projectId: params.projectId,
      submittalNumber: params.submittalNumber,
      title: params.title,
      specificationSection: params.specificationSection,
      contractorName: params.contractorName,
      status: 'SUBMITTED',
    };

    this.submittals.set(submittalId, submittal);
    return submittal;
  }

  public reviewSubmittal(
    submittalId: string,
    decision: 'APPROVED_FOR_SPECIFIED_USE' | 'REJECTED' | 'REVISE_AND_RESUBMIT',
    reviewedBy: string,
    comments?: string
  ): TechnicalSubmittal {
    const submittal = this.submittals.get(submittalId);
    if (!submittal) throw new Error(`Submittal ${submittalId} not found`);

    submittal.status = decision;
    submittal.reviewedBy = reviewedBy;
    submittal.reviewComments = comments;
    submittal.reviewedAt = new Date().toISOString();
    return submittal;
  }

  public reset(): void {
    this.revisions.clear();
    this.rfis.clear();
    this.submittals.clear();
  }
}

export const designAndBim = new DesignAndBimService();
