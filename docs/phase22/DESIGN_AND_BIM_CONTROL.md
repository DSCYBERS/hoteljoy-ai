# AI Hotel OS — Phase 22: Design Information & BIM / IFC Control

## 1. Overview
The **Design Information & BIM Coordination Subsystem** manages the lifecycle of all architectural, structural, MEP, interior design, and life-safety technical drawings and 3D Building Information Models.

### Core Architectural Rules
1. **Cryptographic Immutability**:
   - Every published drawing revision receives a SHA-256 payload checksum.
   - Modifying a file invalidates its seal; new work must be registered under an incremented revision identifier (`Rev 0` $\to$ `Rev 1` $\to$ `Rev 2`).
2. **Automated Superseding Control**:
   - When a new revision for a drawing number is issued, previous versions are automatically flagged as `SUPERSEDED`.
   - Contractors attempting to download or print superseded drawings receive explicit visual and programmatic warnings.
3. **Formal RFI & Submittal Workflows**:
   - RFIs (Requests for Information) are routed strictly to designated discipline leads (Architect of Record, Structural Engineer, MEP Consultant).
   - Technical material submittals (finishes, fixtures, equipment) must receive `APPROVED` or `APPROVED_AS_NOTED` status prior to site installation.
4. **Zero Uncontrolled IFC Parsing**:
   - BIM/IFC uploads pass schema compliance validation prior to spatial element extraction into room and asset databases.
