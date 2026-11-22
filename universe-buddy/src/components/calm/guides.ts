export interface GuideStep {
  title: string;
  copy: string;
  sense: string;
  /** Grounding: how many things to notice. Body scan: which zone is lit (0 = head ... 5 = feet). */
  n: number;
}

export const groundingSteps: GuideStep[] = [
  { n: 5, sense: 'look around', title: 'five things you can see.', copy: 'let your eyes wander. notice colours, shapes, or the light. you don’t have to name them here.' },
  { n: 4, sense: 'notice touch', title: 'four things you can feel.', copy: 'your feet on the floor. your sleeve. the chair beneath you. notice what feels comfortable.' },
  { n: 3, sense: 'listen gently', title: 'three things you can hear.', copy: 'a distant sound, a nearby hum, your own movement. quiet counts, too.' },
  { n: 2, sense: 'notice the air', title: 'two things you can smell.', copy: 'notice the air or something nearby. if nothing comes to mind, it’s okay to skip.' },
  { n: 1, sense: 'one last detail', title: 'one thing you can taste.', copy: 'a sip of water, or simply what’s there. no need to find anything special.' },
];

// n is the zone lit on the body outline, from the head down to the feet.
export const bodyScanSteps: GuideStep[] = [
  { n: 0, sense: 'soften', title: 'forehead and jaw.', copy: 'let your forehead soften. let your teeth part a little. nothing to fix, just notice.' },
  { n: 1, sense: 'let go', title: 'neck and shoulders.', copy: 'let your shoulders drop, even by a millimetre. you don’t have to hold them up.' },
  { n: 2, sense: 'rest', title: 'arms and hands.', copy: 'notice your hands. warm or cool, still or restless. let them rest wherever they are.' },
  { n: 3, sense: 'notice', title: 'chest and belly.', copy: 'notice your breathing without changing it. the belly can be soft.' },
  { n: 4, sense: 'settle', title: 'hips and legs.', copy: 'feel where your body meets the seat or bed. let it hold you for a moment.' },
  { n: 5, sense: 'arrive', title: 'feet.', copy: 'feel your feet and what’s under them. you’re here, and that’s enough.' },
];
