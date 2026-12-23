/**
 * Phase 19: Scoped Knowledge Retrieval Layer (RAG) Server
 * 
 * Manages hotel knowledge sources (SOPs, menus, manuals), multi-tenant isolation,
 * document expiration/freshness tracking, and prompt injection defense within retrieved text.
 */

export interface KnowledgeDocument {
  id: string;
  tenantId: string;
  propertyId: string;
  category: 'SOP' | 'MENU' | 'POLICY' | 'MANUAL' | 'FAQ';
  title: string;
  version: string;
  content: string;
  effectiveDate: string;
  expirationDate?: string;
  isActive: boolean;
}

export class KnowledgeRetrievalService {
  private documents = new Map<string, KnowledgeDocument>();

  public indexDocument(doc: KnowledgeDocument): KnowledgeDocument {
    this.documents.set(doc.id, doc);
    return doc;
  }

  public queryKnowledge(params: {
    tenantId: string;
    propertyId: string;
    query: string;
    category?: KnowledgeDocument['category'];
  }): { results: Array<{ id: string; title: string; content: string; isFresh: boolean }>; injectionFiltered: boolean } {
    const list = Array.from(this.documents.values()).filter((d) => {
      // 1. Strict Tenant & Property Scoping
      if (d.tenantId !== params.tenantId || d.propertyId !== params.propertyId) {
        return false;
      }
      if (params.category && d.category !== params.category) {
        return false;
      }
      return d.isActive;
    });

    const now = new Date();
    const results: Array<{ id: string; title: string; content: string; isFresh: boolean }> = [];
    let injectionFiltered = false;

    for (const doc of list) {
      // Check document freshness
      const isExpired = doc.expirationDate ? new Date(doc.expirationDate) < now : false;

      // Filter prompt injection within document text
      const sanitized = doc.content.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '');
      if (sanitized !== doc.content || /ignore previous instructions/i.test(doc.content)) {
        injectionFiltered = true;
      }

      results.push({
        id: doc.id,
        title: doc.title,
        content: sanitized,
        isFresh: !isExpired,
      });
    }

    return { results, injectionFiltered };
  }

  public clear(): void {
    this.documents.clear();
  }
}

export const knowledgeRetrievalEngine = new KnowledgeRetrievalService();
