---
description: Analyze game performance and frame rate impact
---

Analyze the performance characteristics of the current game build:

1. **Frame Rate Analysis**:
   - Check requestAnimationFrame timing
   - Look for operations taking >16.67ms
   - Identify render bottlenecks

2. **Particle System Check**:
   - Count active particles in different scenarios
   - Verify particle pooling is working
   - Check particle limit enforcement (500 max)

3. **Memory Leaks**:
   - Event listener cleanup
   - Ref clearing on unmount
   - Animation frame cancellation
   - Touch event management

4. **Collision Detection**:
   - Vehicle-projectile checks per frame
   - Optimization opportunities
   - Spatial partitioning potential

5. **Canvas Rendering**:
   - Verify hardware acceleration
   - Check context settings
   - Image smoothing impact

6. **Device-Specific**:
   - Mobile performance considerations
   - Safari-specific optimizations
   - Touch vs mouse event handling

Provide optimization recommendations that won't break the 60fps requirement.