// AI HOTEL OS — PHASE 6
// OpenTelemetry-Compatible Tracing, Structured Logging & PII Scrubbing Engine
import * as crypto from 'crypto';

export interface TraceSpan {
  traceId: string;
  spanId: string;
  parentSpanId?: string;
  serviceName: string;
  operationName: string;
  startTime: number;
  durationMs: number;
  tags: Record<string, string | number | boolean>;
  status: 'OK' | 'ERROR';
}

export interface StructuredLog {
  timestamp: string;
  level: 'DEBUG' | 'INFO' | 'WARN' | 'ERROR';
  serviceName: string;
  traceId?: string;
  message: string;
  attributes: Record<string, any>;
}

export class ObservabilityTelemetryService {
  private static spans: TraceSpan[] = [];
  private static logs: StructuredLog[] = [];

  /**
   * Sanitizes PII from logs and attributes: removes credit cards, CVVs, passwords.
   */
  static sanitizeAttributes(attrs: Record<string, any>): Record<string, any> {
    const sanitized = { ...attrs };

    const redactRegex = /card|cvv|password|secret|token|ssn|auth/i;
    for (const key in sanitized) {
      if (redactRegex.test(key)) {
        sanitized[key] = '[REDACTED_BY_SECOPS]';
      } else if (typeof sanitized[key] === 'string') {
        // Redact potential 16-digit credit card pattern
        sanitized[key] = sanitized[key].replace(/\b\d{4}[ -]?\d{4}[ -]?\d{4}[ -]?\d{4}\b/g, '[REDACTED_CARD_PAN]');
      }
    }
    return sanitized;
  }

  static createSpan(params: {
    serviceName: string;
    operationName: string;
    traceId?: string;
    parentSpanId?: string;
    tags?: Record<string, any>;
  }): { spanId: string; traceId: string; endSpan: (status?: 'OK' | 'ERROR') => TraceSpan } {
    const traceId = params.traceId || `trc_${crypto.randomBytes(16).toString('hex')}`;
    const spanId = `spn_${crypto.randomBytes(8).toString('hex')}`;
    const startTime = Date.now();

    return {
      traceId,
      spanId,
      endSpan: (status = 'OK'): TraceSpan => {
        const duration = Date.now() - startTime;
        const span: TraceSpan = {
          traceId,
          spanId,
          parentSpanId: params.parentSpanId,
          serviceName: params.serviceName,
          operationName: params.operationName,
          startTime,
          durationMs: duration,
          tags: this.sanitizeAttributes(params.tags || {}),
          status,
        };
        ObservabilityTelemetryService.spans.push(span);
        return span;
      },
    };
  }

  static recordLog(params: {
    level: StructuredLog['level'];
    serviceName: string;
    message: string;
    traceId?: string;
    attributes?: Record<string, any>;
  }): StructuredLog {
    const log: StructuredLog = {
      timestamp: new Date().toISOString(),
      level: params.level,
      serviceName: params.serviceName,
      traceId: params.traceId,
      message: params.message.replace(/\b\d{4}[ -]?\d{4}[ -]?\d{4}[ -]?\d{4}\b/g, '[REDACTED_CARD_PAN]'),
      attributes: this.sanitizeAttributes(params.attributes || {}),
    };

    this.logs.push(log);
    return log;
  }

  static getSpans(): TraceSpan[] {
    return [...this.spans];
  }

  static getLogs(): StructuredLog[] {
    return [...this.logs];
  }

  static reset(): void {
    this.spans = [];
    this.logs = [];
  }
}
