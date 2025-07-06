---
description: Add a new level to the game with proper configuration
---

Add a new level to Car Destroyer: Level $ARGUMENTS

Please follow these steps:

## 1. Update Constants
- Find TOTAL_LEVELS constant and increment if needed
- Check if level number exceeds current max (35)

## 2. Determine Level Theme
Based on level number, assign to appropriate theme:
- 1-5: City Lights (blue)
- 6-10: Desert Highway (yellow) 
- 11-15: Mountain Pass (green)
- 16-20: Coastal Road (cyan)
- 21-25: Industrial Zone (gray)
- 26-30: Tech Savannah (purple)
- 31-35: Volcano Valley (red)

## 3. Calculate Difficulty
- Target cars: Use getLevelTarget() formula
- Number of roads: Use getNumberOfRoads() formula
- Vehicle spawn rate adjustments

## 4. Add to LEVEL_THEMES Array
Find the appropriate theme and add the level number.

## 5. Test Level Configuration
Provide console commands to test:
```javascript
// Jump to new level
playerData.unlockedLevels.push($ARGUMENTS);
currentLevel = $ARGUMENTS;
```

## 6. Visual Considerations
- Background particles for theme
- Road layout (2-4 roads based on level)
- Color scheme matching theme

## 7. Balance Check
- Is difficulty progression smooth?
- Are rewards (coins) appropriate?
- Does it maintain 60fps?

Show me the exact code changes needed.