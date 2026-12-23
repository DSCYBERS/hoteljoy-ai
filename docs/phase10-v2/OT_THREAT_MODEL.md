# OPERATIONAL TECHNOLOGY (OT) THREAT MODEL SPECIFICATION
## Aligned with NIST SP 800-82 Rev. 3 & NISTIR 8259A

### 1. Threat Landscape
Hotel building automation systems frequently run legacy protocols (Modbus, BACnet) lacking native encryption or authentication.
Threat vectors addressed:
1. **Rogue Actuation / Malicious Overheating**: An attacker attempting to force chiller/boiler setpoints to induce physical damage or extreme discomfort.
2. **Firmware Tampering / Edge Supply Chain**: Unauthorized binary execution on edge hardware.
3. **Lateral Movement from Guest Wi-Fi to BMS**: Bridging between guest internet and building operational networks.
4. **Command Injection / Replay Attacks**: Intercepting and replaying BACnet/Modbus packets.
5. **PII and Presence Exfiltration**: Inferring guest presence from real-time PIR and power telemetry.

### 2. Defensive Controls & NIST Alignment
- **Zero Direct Exposure (NIST SP 800-82 Rev. 3)**: Physical network segregation. OT fieldbuses exist solely on dedicated VLANs isolated from corporate/guest networks by Next-Gen Firewalls.
- **Cryptographic Attestation (NISTIR 8259A)**: Secure boot and TPM 2.0 hardware root-of-trust for Edge Gateways.
- **Signed Command Payloads**: Every cloud-to-edge command envelope is digitally signed with Ed25519 keys, timestamped, and nonce-checked.
- **Anonymized Fleet Telemetry**: Telemetry sent to the cloud contains only anonymized equipment IDs and room identifiers without guest names, booking IDs, or billing records.
- **Permanent S4 Airgap**: Fire alarm systems and elevators are connected strictly via optocoupled or dry-contact read-only taps, preventing any possibility of software actuation.
