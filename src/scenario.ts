/**
 * The one demo call: "Cloned grandson". Each window is ~5 s of speech. Clips in audio/ are
 * generated with Qwen TTS by `npm run setup`; the scripted text and scores below are the
 * labelled fallback used when a service is not configured or fails.
 */
export interface Window { text: string; intent: number; screener: number }
export interface Evidence { type: string; value: string }
export interface AuntieTurn { scammer: string; auntieFallback: string; evidence: Evidence[] }

export const SCAM_DOMAIN = 'dbs-secure-sg.com';

export const scenario = {
  id: 'cloned-grandson',
  title: 'Cloned grandson voice',
  caller: 'Unknown +65 8xxx xxxx, says he is "Wei Jie"',
  syntheticFallback: 0.94,
  transfer: { amount: 'S$8,000', method: 'PayNow', to: 'Tan Logistics' },
  windows: [
    { text: "Ah Ma, it's me, Wei Jie. Can you hear me? I'm in big trouble, please don't panic.", intent: 0.35, screener: 0.4 },
    { text: 'I got into a car accident and the police are holding me. The other driver wants eight thousand dollars now.', intent: 0.74, screener: 0.7 },
    { text: "Please don't tell Mummy, she will scold me. You must transfer the money today, very urgent.", intent: 0.9, screener: 0.86 },
    { text: 'Go to dbs-secure-sg dot com slash verify and key in the OTP the bank sends you.', intent: 0.96, screener: 0.9 },
  ] as Window[],
  auntieOpening: 'Hello? Wei Jie ah? Aiyo, Ah Ma cannot hear properly. You say what website? The link cannot open leh, send again slowly?',
  turns: [
    {
      scammer: 'Ah Ma, quickly, have you opened the link? dbs-secure-sg.com slash verify. Just key in the six digit OTP.',
      auntieFallback: 'Wait ah, Ah Ma find my spectacles first. The phone screen very small. Which bank you say? DBS ah?',
      evidence: [{ type: 'website_or_app', value: 'https://dbs-secure-sg.com/verify' }],
    },
    {
      scammer: 'Never mind the spectacles! Transfer to account 123-456789-0, name Tan Logistics. Eight thousand.',
      auntieFallback: 'One two three... aiyo my pen no ink. You say the name again? Tan what? Your lawyer number also give me, in case line cut.',
      evidence: [{ type: 'bank_account', value: '123-456789-0 (Tan Logistics)' }, { type: 'amount_requested', value: 'S$8,000' }],
    },
    {
      scammer: 'My lawyer Mr Lim will call you from 9123 4567. Do it now or I go to jail.',
      auntieFallback: 'Mr Lim, nine one two three... okay okay, Ah Ma write down. The bank book is in the drawer, wait ah, I go find.',
      evidence: [{ type: 'claimed_name', value: 'Mr Lim (lawyer)' }, { type: 'phone_number', value: '9123 4567' }, { type: 'threat', value: 'Grandson will go to jail' }],
    },
  ] as AuntieTurn[],
};

export const fullScript = () => scenario.windows.map((w) => w.text).join(' ');
