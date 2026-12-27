/** Who answers when someone in India is in danger or in distress. These are facts, so they are written here and never by a model.
 * Checked on 27 Dec 2026: pib.gov.in (14416 and 1098), myscheme.gov.in (181), and 112 in both. */
export const HELP = {
  mind: { number: '14416', name: 'Tele-MANAS', who: 'Tele-MANAS, trained counsellors, free, day and night, in many Indian languages', when: 'someone who does not want to live, wants to hurt themselves or is in deep distress' },
  child: { number: '1098', name: 'Childline', who: 'Childline, free, day and night', when: 'a child or student who is beaten, touched or abused' },
  woman: { number: '181', name: 'Women helpline', who: 'the women helpline, free, day and night', when: 'a woman who is beaten, threatened or abused' },
  now: { number: '112', name: 'Emergency', who: 'the emergency number for ambulance, police and fire', when: 'an accident, poison, fire, someone unconscious, or an attack going on right now' },
} as const;
export type HelpFor = keyof typeof HELP;
