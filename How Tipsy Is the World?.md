# 🍷 PROJECT SPECIFICATION: DRUNKONOMICS (세계는 지금 몇 잔째?)

> **Context for AI/LLM Code Generation**  
> This specification document is structured for AI systems and developers to implement an interactive data visualization website using Next.js and Rive canvas components.

---

## 1. Project Concept & Vision

* **Project Title:** Drunkonomics (Korean: 세계는 지금 몇 잔째?)
* **Core Question:** "Why do people and nations drink more during crises?"
* **Concept:** An interactive data visualization web application that presents global alcohol consumption trends linked with historical/economic crises (e.g., 2008 Financial Crisis, 2020 COVID-19 Pandemic).
* **Tone & Style:** 2D Flat Vector / Duolingo-style character design with a cheerful yet insightful party/gathering atmosphere.

---

## 2. Technical Stack & Dependencies

* **Framework:** Next.js (React)
* **Animation Engine:** `@rive-app/react-canvas`
* **Styling:** Tailwind CSS / CSS Modules
* **State Management:** React `useState`, `useEffect` for timeline slider control
* **Data Format:** JSON-based WHO Alcohol Consumption & Historical Event datasets

---

## 3. Rive State Machine Architecture

The single base character asset contains layers for multiple nations and states controlled via Rive Inputs.

### 3.1 Rive State Machine Inputs

```typescript
interface RiveCharacterInputs {
  // 0 to 100: Controls character intoxication animation states
  drunkennessLevel: number; 

  // 0: Korea (KOR), 1: USA (USA), 2: Russia (RUS), 3: France (FRA)
  countryId: number; 

  // Trigger: Executes clinking/cheering animation between characters
  onToast: boolean; 

  // Trigger: Executes reaction animation when character is clicked
  onClick: boolean; 
}
```

### 3.2 Visual State Thresholds (`drunkennessLevel`)

1. **`0 ~ 20` (Sober):** Upright posture, subtle smile, holding a glass stably.
2. **`21 ~ 50` (Tipsy):** Mild facial blush, cheerful expression, slight swaying.
3. **`51 ~ 80` (Drunk):** Heavy blush, squinched eyes, uncoordinated body wobble (IK constraint active).
4. **`81 ~ 100` (Passed Out):** Slumping over the table, dropped bottles, sleeping/tongue-out animation.

---

## 4. Key Historical Events & Data Mapping

Each timeline year maps to historical crisis events and country-specific drinking indices.

```json
[
  {
    "year": 1991,
    "event": {
      "title": "Collapse of the Soviet Union",
      "country": "RUS",
      "description": "Economic disruption and job losses led to extreme alcohol consumption spikes in post-Soviet states."
    },
    "data": {
      "KOR": { "alcohol": 8.5, "drunkLevel": 45 },
      "USA": { "alcohol": 9.8, "drunkLevel": 50 },
      "RUS": { "alcohol": 14.5, "drunkLevel": 95 },
      "FRA": { "alcohol": 13.8, "drunkLevel": 75 }
    }
  },
  {
    "year": 1997,
    "event": {
      "title": "Asian Financial Crisis (IMF)",
      "country": "KOR",
      "description": "Mass layoffs and economic restructuring triggered anxiety-driven alcohol consumption in South Korea."
    },
    "data": {
      "KOR": { "alcohol": 10.8, "drunkLevel": 85 },
      "USA": { "alcohol": 9.5, "drunkLevel": 48 },
      "RUS": { "alcohol": 12.8, "drunkLevel": 80 },
      "FRA": { "alcohol": 12.2, "drunkLevel": 70 }
    }
  },
  {
    "year": 2008,
    "event": {
      "title": "Global Financial Crisis",
      "country": "USA",
      "description": "Housing loss and retirement savings depletion caused a 41-70% increase in heavy drinking among affected adults (Mulia et al., 2014)."
    },
    "data": {
      "KOR": { "alcohol": 9.2, "drunkLevel": 55 },
      "USA": { "alcohol": 10.4, "drunkLevel": 85 },
      "RUS": { "alcohol": 15.2, "drunkLevel": 90 },
      "FRA": { "alcohol": 12.0, "drunkLevel": 65 }
    }
  },
  {
    "year": 2020,
    "event": {
      "title": "COVID-19 Global Pandemic & Lockdowns",
      "country": "GLOBAL",
      "description": "Stay-at-home orders led to a 3x increase in binge-drinking frequency globally (Pollard et al., 2020)."
    },
    "data": {
      "KOR": { "alcohol": 8.2, "drunkLevel": 65 },
      "USA": { "alcohol": 9.9, "drunkLevel": 80 },
      "RUS": { "alcohol": 10.5, "drunkLevel": 70 },
      "FRA": { "alcohol": 11.2, "drunkLevel": 65 }
    }
  }
]
```

---

## 5. UI/UX Structure & Component Layout

1. **Main Scene Area (Header / Hero)**
   * Rive Canvas rendering character instances around a central party table.
   * Characters automatically update their `drunkennessLevel` input when the year changes.
2. **Interactive Timeline Bar (Footer)**
   * A range slider spanning from 1990 to 2026.
   * Special event marker icons pinned at key milestone years (1991, 1997, 2008, 2020).
3. **Event Modal / Toast Card**
   * Displays the research background and cause of intoxication when a user clicks a character or an event marker.