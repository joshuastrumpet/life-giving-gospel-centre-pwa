import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { pushDialog } from '../../app/navigation';
import { isInstalled } from '../../pwa/install';
import './tour.css';

interface Step {
  /** The real button this step points at. */
  at?: string;
  title: string;
  en: string;
  ta: string;
}
const tab = (number: number) => `.nav-item:nth-child(${number})`;
const STEPS: Step[] = [
  { title: 'Welcome!', en: 'Here is a quick look around the app. It takes less than a minute.', ta: 'செயலியை விரைவாகச் சுற்றிப் பார்ப்போம்.' },
  { at: tab(1), title: 'Home', en: 'The verse of the day, church timings, and the latest message.', ta: 'இன்றைய வசனம், ஆராதனை நேரங்கள், புதிய செய்தி.' },
  { at: tab(2), title: 'Resources', en: 'Read the Bible in Tamil or English. Download it once to read without internet.', ta: 'தமிழ், ஆங்கில வேதாகமம். ஒருமுறை பதிவிறக்கினால் இணையம் இல்லாமலும் படிக்கலாம்.' },
  { at: tab(3), title: 'Media', en: 'Watch messages and read articles.', ta: 'செய்திகளைப் பார்க்கலாம், கட்டுரைகளைப் படிக்கலாம்.' },
  { at: tab(4), title: 'Apps', en: 'Bible maps, quiet time, and a Bible explorer for children.', ta: 'வேதாகம வரைபடம், தியானம், சிறுவர் வேதாகமம்.' },
  { at: tab(5), title: 'More', en: 'Contact us, change the text size, or see this tour again.', ta: 'தொடர்பு கொள்ள, எழுத்தின் அளவை மாற்ற, இந்த வழிகாட்டியை மீண்டும் பார்க்க.' },
  { at: '.top-bar__bell', title: 'Church messages', en: 'Tap the bell to read messages from the church. A red dot means there is a new one.', ta: 'சபையின் அறிவிப்புகளைப் படிக்க மணியைத் தட்டவும். சிவப்புப் புள்ளி இருந்தால் புதிய அறிவிப்பு உள்ளது.' },
];

const SEEN = 'lggc.tour';
/** The installed app shows it once by itself. Afterwards it is in More. */
export function shouldTour() {
  try {
    return isInstalled() && localStorage.getItem(SEEN) === null;
  } catch {
    return false;
  }
}

export function Tour({ onClosed }: { onClosed: () => void }) {
  const [steps] = useState(() => STEPS.filter((s) => !s.at || document.querySelector(s.at)));
  const [index, setIndex] = useState(0);
  const [, redraw] = useState({});
  const ref = useRef<HTMLDialogElement>(null);
  const close = useRef(() => {});
  const step = steps[index];
  const last = index === steps.length - 1;

  useLayoutEffect(() => {
    ref.current!.showModal();
    ref.current!.focus();
    close.current = pushDialog(() => {
      try {
        localStorage.setItem(SEEN, '1');
      } catch {
        // Storage blocked: then it never opens by itself either.
      }
      onClosed();
    });
    const moved = () => redraw({});
    addEventListener('resize', moved);
    return () => removeEventListener('resize', moved);
  }, []);

  const box = step.at ? document.querySelector(step.at)!.getBoundingClientRect() : null;
  const above = box !== null && box.top > innerHeight / 2;
  const place = !box ? {} : above ? { bottom: `${innerHeight - box.top + 20}px` } : { top: `${box.bottom + 20}px` };

  return (
    <dialog
      ref={ref}
      class={box ? 'tour' : 'tour tour--start'}
      tabIndex={-1}
      aria-label="Tour of the app"
      onCancel={(e) => {
        e.preventDefault();
        close.current();
      }}
    >
      {box && <div class="tour__ring" style={{ top: `${box.top}px`, left: `${box.left}px`, width: `${box.width}px`, height: `${box.height}px` }} />}
      <div class="tour__card" style={place}>
        <div aria-live="polite">
          {!box && <img src="./church_logo.png" alt="" />}
          <h2 class="title-large">{step.title}</h2>
          <p class="body-medium">{step.en}</p>
          <p class="tour__tamil body-medium" lang="ta">
            {step.ta}
          </p>
        </div>
        <div class="tour__dots" role="img" aria-label={`Step ${index + 1} of ${steps.length}`}>
          {steps.map((s, i) => (
            <span key={s.title} class={i === index ? 'tour__dot tour__dot--now' : 'tour__dot'} />
          ))}
        </div>
        <div class="tour__actions">
          {!last && (
            <button type="button" class="tour__skip label-large" onClick={() => close.current()}>
              Skip
            </button>
          )}
          {index > 0 && (
            <button type="button" class="button label-large" onClick={() => setIndex(index - 1)}>
              Back
            </button>
          )}
          <button type="button" class="button button--filled label-large" onClick={() => (last ? close.current() : setIndex(index + 1))}>
            {last ? 'Done' : index === 0 ? 'Start' : 'Next'}
          </button>
        </div>
      </div>
    </dialog>
  );
}
