// AI HOTEL OS — PHASE 7
// Hotel Staff Training Center & Role-Based Academy

export type StaffRoleCategory =
  | 'RECEPTIONIST'
  | 'RESERVATIONS_MANAGER'
  | 'GENERAL_MANAGER'
  | 'REVENUE_MANAGER'
  | 'HOUSEKEEPING_SUPERVISOR'
  | 'HOUSEKEEPING_STAFF'
  | 'RESTAURANT_CASHIER'
  | 'KITCHEN_STAFF'
  | 'ACCOUNTANT'
  | 'HOTEL_OWNER';

export interface TrainingCourse {
  id: string;
  roleCategory: StaffRoleCategory;
  courseTitle: string;
  description: string;
  modulesCount: number;
}

export interface TrainingEnrollmentRecord {
  id: string;
  propertyId: string;
  staffUserId: string;
  staffName: string;
  roleCategory: StaffRoleCategory;
  progressPercentage: number;
  assessmentScore?: number;
  isCertified: boolean;
  certifiedAt?: string;
}

export class TrainingAcademyService {
  private static courses: Map<StaffRoleCategory, TrainingCourse> = new Map();
  private static enrollments: Map<string, TrainingEnrollmentRecord> = new Map();

  static {
    this.seedCourses();
  }

  static seedCourses(): void {
    const roles: Array<{ role: StaffRoleCategory; title: string; desc: string }> = [
      { role: 'RECEPTIONIST', title: 'Front Desk Excellence & Express Check-In', desc: 'Guest arrival, ID verification, key encoding, room moves, and quick folio settlement.' },
      { role: 'RESERVATIONS_MANAGER', title: 'CRS, Direct Engine & Allocation Controls', desc: 'Direct booking quotes, room block management, and waitlist prioritization.' },
      { role: 'GENERAL_MANAGER', title: 'Hotel Operations Super Hub & Executive Control', desc: 'Daily operations overview, staff task assignment, revenue tracking, and emergency SOPs.' },
      { role: 'REVENUE_MANAGER', title: 'AI Revenue Command Center & Pricing Approvals', desc: 'Demand forecasting, rate parity oversight, dynamic pricing proposals, and simulation.' },
      { role: 'HOUSEKEEPING_SUPERVISOR', title: 'Floor Inspection, Turndown & Room Status', desc: 'Automated room state transitions (Dirty -> In-Progress -> Clean -> Inspected).' },
      { role: 'HOUSEKEEPING_STAFF', title: 'Mobile Room Cleaning & Minibar Replenishment', desc: 'Real-time room status updates and linen/asset tracking.' },
      { role: 'RESTAURANT_CASHIER', title: 'Restaurant POS, Table Billing & Room Charge Routing', desc: 'Menu ordering, split checks, and room folio charge posting.' },
      { role: 'KITCHEN_STAFF', title: 'Kitchen Display System (KDS) & Order Expediting', desc: 'KOT management, prep timers, and order ready alerts.' },
      { role: 'ACCOUNTANT', title: 'Folio Accounting, GST Ledger & Night Audit Balancing', desc: 'City ledger, advance deposits, daily audit trial balance, and tax exports.' },
      { role: 'HOTEL_OWNER', title: 'Commercial Analytics, SaaS Subscriptions & Governance', desc: 'Multi-property P&L overview, direct booking share, and subscription controls.' },
    ];

    for (const r of roles) {
      this.courses.set(r.role, {
        id: `crs_${r.role.toLowerCase()}`,
        roleCategory: r.role,
        courseTitle: r.title,
        description: r.desc,
        modulesCount: 5,
      });
    }
  }

  static enrollStaff(params: {
    propertyId: string;
    staffUserId: string;
    staffName: string;
    roleCategory: StaffRoleCategory;
  }): TrainingEnrollmentRecord {
    const id = `enr_${params.propertyId}_${params.staffUserId}`;
    const enrollment: TrainingEnrollmentRecord = {
      id,
      propertyId: params.propertyId,
      staffUserId: params.staffUserId,
      staffName: params.staffName,
      roleCategory: params.roleCategory,
      progressPercentage: 0,
      isCertified: false,
    };
    this.enrollments.set(id, enrollment);
    return enrollment;
  }

  static completeAssessment(enrollmentId: string, scorePercentage: number): TrainingEnrollmentRecord {
    const enr = this.enrollments.get(enrollmentId);
    if (!enr) throw new Error('Enrollment not found');

    enr.assessmentScore = scorePercentage;
    enr.progressPercentage = 100;
    enr.isCertified = scorePercentage >= 80;
    if (enr.isCertified) {
      enr.certifiedAt = new Date().toISOString();
    }
    return enr;
  }

  static isStaffCertified(propertyId: string, staffUserId: string): boolean {
    const enr = this.enrollments.get(`enr_${propertyId}_${staffUserId}`);
    return !!enr && enr.isCertified;
  }

  static listEnrollments(propertyId?: string): TrainingEnrollmentRecord[] {
    const all = Array.from(this.enrollments.values());
    if (propertyId) return all.filter((e) => e.propertyId === propertyId);
    return all;
  }

  static reset(): void {
    this.enrollments.clear();
    this.seedCourses();
  }
}
