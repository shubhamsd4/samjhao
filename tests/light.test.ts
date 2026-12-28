import { expect, test } from 'vitest';
import { bodyFor } from '../shared/play/bodies.ts';

test.each([
  ['lens', ['How do glasses fix blurred sight?', 'How does a lens bend light?', 'Why does a mirror show things reversed?', 'How does a camera make a photo?', 'चश्मे से धुंधला दिखना कैसे ठीक होता है?', 'আয়নায় সব উল্টো দেখায় কেন?', 'மங்கலா தெரியுறதை மூக்குக் கண்ணாடி எப்படி சரி பண்ணுது?', 'కళ్లజోడు పెట్టుకుంటే మసక ఎలా పోతుంది?', 'ಕನ್ನಡಕ ಹಾಕಿದ್ರೆ ಮಂಜು ಮಂಜು ಹೇಗೆ ಸರಿ ಹೋಗುತ್ತೆ?', 'ਸ਼ੀਸ਼ੇ ਵਿੱਚ ਉਲਟਾ ਕਿਉਂ ਦਿਸਦਾ ਹੈ?']],
  ['prism', ['Where do the seven colours of a rainbow come from?', 'Send light through a prism', 'Why does the sky look blue?', 'इंद्रधनुष में सात रंग कहाँ से आते हैं?', 'আকাশ নীল দেখায় কেন?', 'முப்பட்டகம் வழியா ஒளியை அனுப்புங்க', 'ਅਸਮਾਨ ਨੀਲਾ ਕਿਉਂ ਦਿਸਦਾ ਹੈ?']],
  ['sound', ['How does sound travel through air?', 'What makes a voice deep or shrill?', 'How does an echo happen?', 'आवाज़ हवा में कैसे चलती है?', 'শব্দ হাওয়ার মধ্যে দিয়ে যায় কীভাবে?', 'ஒலி காத்துல எப்படி பயணிக்குது?', 'ପ୍ରତିଧ୍ୱନି କେମିତି ହୁଏ?']],
])('%s is found by its questions', (id, texts) => { for (const x of texts) expect(bodyFor(x)?.id, x).toBe(id); });
test('words with another meaning bring up none of these', () => { for (const x of ['A glass of water', 'ಕನ್ನಡಿಗರ ಇತಿಹಾಸ', 'Mirror neurons', 'Olympic games', 'ஒலிம்பிக் போட்டி', 'বিপরীত শব্দ', 'Rainbow trout', 'Albert Einstein', 'आइंस्टीन']) expect(bodyFor(x), x).toBeNull(); });
test('the eye, the solids and the ear keep their own questions', () => { expect(bodyFor('How does the lens of the eye work?')?.id).toBe('eye'); expect(bodyFor('Volume of a triangular prism')?.id).toBe('solids'); for (const x of ['How does the ear hear sound?', 'कान आवाज़ कैसे सुनता है?']) expect(bodyFor(x)?.id).not.toBe('sound'); });
