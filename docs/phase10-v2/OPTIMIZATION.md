# HVAC & ENERGY OPTIMIZATION STRATEGIES SPECIFICATION

### 1. Optimization Strategies
The optimization engine continuously computes setpoint recommendations and operating schedules:
1. **Vacant Room Drift-Band Setback**:
   - In occupied rooms: strictly enforce guest setpoint (e.g., 21.5°C).
   - In vacant rooms: allow temperature to drift to eco-setpoints (25.5°C in summer cooling, 18.5°C in winter heating).
   - **PMS Pre-Arrival Conditioning**: 45 minutes prior to scheduled guest check-in (or upon front desk keycard creation), ramp room back to default arrival temperature (22.0°C).
2. **Thermal Inertia Pre-Cooling**:
   - Pre-cool thermal mass of public areas (ballrooms, lobbies) by 1.0°C during low-cost utility hours (03:00 - 06:00).
   - Float setpoint up by 1.5°C during on-peak tariff hours (14:00 - 18:00) without degrading guest comfort.
3. **Chilled Water Supply Temperature Reset (CHWST Reset)**:
   - When cooling load is low (< 60%), reset chilled water supply temperature from 6.0°C up to 9.0°C, reducing chiller compressor lift and saving 2–3% per °C.
4. **Economizer Free Cooling**:
   - Modulate outside air dampers to 100% when ambient enthalpy is lower than return air enthalpy and outdoor temperature is between 12°C and 18°C.
5. **Peak Demand Shaving**:
   - Predicts 15-minute rolling utility demand window. Staggers auxiliary equipment and electric water heaters when projected peak exceeds contract threshold.
