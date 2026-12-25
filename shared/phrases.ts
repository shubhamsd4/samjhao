/** The tutor's fixed lines: Hinglish as it is spoken, then English, which the other languages are translated from. */
export const PHRASES = {
  practice: ['मुझे कभी भी रोक सकते हो। अभी try करो, बोलो "रुको"।', 'You can stop me any time. Try it now: say "wait".'],
  practiced: ['बस, ऐसे ही! चलो, शुरू करते हैं।', 'That is all it takes. Let us start.'],
  think: ['अच्छा सवाल, एक second।', 'Good question, one second.'],
  making: ['इसके लिए एक slide देखो, बस एक second।', 'Here comes a slide for that, one second.'],
  back: ['चलो, वहीं से आगे बढ़ते हैं।', 'Let us pick up where we stopped.'],
  unclear: ['ठीक से सुना नहीं, फिर से बोलो।', 'I did not catch that. Say it once more.'],
  right: ['बिल्कुल सही!', 'Exactly right!'],
  wrong: ['अभी नहीं।', 'Not quite.'],
  again: ['एक और तरीके से देखते हैं।', 'Let us look at it another way.'],
  more: ['थोड़ा और बताओ।', 'Tell me a little more.'],
  next: ['अब अगला idea।', 'Now the next idea.'],
  watch: ['पहले यह clip देखो।', 'First, watch this clip.'],
  skip: ['कोई बात नहीं, आगे बढ़ते हैं।', 'No problem, let us move on.'],
  done: ['हो गया! आज तुमने यह सब सीखा।', 'All done! This is what you learned today.'],
  known: ['यह तुम्हें आता है, तो सीधे आगे चलते हैं।', 'You already know this one, so let us skip ahead.'],
  basic: ['पहले एक छोटी सी basic चीज़ देखते हैं।', 'First, one small basic thing.'],
  notsaid: ['यह recording में नहीं है, पर इतना बता दूँ।', 'That is not in the recording, but here is what I know.'],
  trouble: ['कुछ गड़बड़ हुई, फिर से बोलो।', 'Something went wrong. Please say it again.'],
} as const;
export type PhraseKey = keyof typeof PHRASES;
