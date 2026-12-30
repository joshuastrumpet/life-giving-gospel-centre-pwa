import { useRef } from 'preact/hooks';
import { Dialog } from '../../app/Dialog';
import { COMMITMENT, HISTORY, MISSION, MOTTO, OVERVIEW, TAGLINE, VISION } from '../../data/about';
import { becomeTester } from '../../push/push';
import { PopupTitle } from './More';

const paragraphs = (text: string) => text.split('\n\n').map((p) => <p key={p}>{p}</p>);

/** Five quick taps on the version open the admin screen. This only hides it: the login protects it. */
function useFiveTaps(done: () => void) {
  const taps = useRef<number[]>([]);
  return () => {
    taps.current = [...taps.current.slice(-4), Date.now()];
    if (taps.current.length === 5 && taps.current[4] - taps.current[0] < 3000) done();
  };
}

export function AboutDialog({ onClosed, onAdmin }: { onClosed: () => void; onAdmin: () => void }) {
  const toAdmin = useRef(false);
  const close = useRef(() => {});
  const tapVersion = useFiveTaps(() => {
    becomeTester();
    toAdmin.current = true;
    close.current();
  });
  return (
    <Dialog
      label="About our church"
      wide
      onClosed={() => {
        onClosed();
        if (toAdmin.current) onAdmin();
      }}
      title={
        <>
          <PopupTitle icon="church" title="Life Giving Gospel Centre" text="Neelankarai & Kannagi Nagar Assemblies" class="popup-title__violet" />
          <p class="about__area body-small">ECR & OMR, Chennai, Tamil Nadu, India</p>
        </>
      }
    >
      {(closeDialog) => {
        close.current = closeDialog;
        return (
          <div class="about body-medium">
            <p class="about__tagline label-small">“{TAGLINE}”</p>
            <p>{OVERVIEW}</p>
            <h3 class="title-small">Our History</h3>
            {paragraphs(HISTORY)}
            <h3 class="title-small">Our Vision</h3>
            <p class="about__vision">{VISION}</p>
            <h3 class="title-small">Our Mission</h3>
            <ul>
              {MISSION.map(([title, text]) => (
                <li key={title}>
                  <strong>{title}</strong>
                  <span class="body-small">{text}</span>
                </li>
              ))}
            </ul>
            <h3 class="title-small">Our Commitment</h3>
            {paragraphs(COMMITMENT)}
            <p class="about__motto label-small">{MOTTO}</p>
            <p class="about__copyright label-small">© Joshua's Trumpet, 2026</p>
            <p class="about__esv body-small">
              Daily verses marked ESV: “Scripture quotations are from the ESV® Bible (The Holy Bible, English Standard Version®), © 2001 by Crossway, a
              publishing ministry of Good News Publishers. ESV Text Edition: 2025. The ESV text may not be quoted in any publication made available to the
              public by a Creative Commons license. The ESV may not be translated in whole or in part into any other language. Used by permission. All
              rights reserved.”{' '}
              <a href="https://www.esv.org" target="_blank" rel="noopener">
                www.esv.org
              </a>
            </p>
            <p class="about__esv body-small">
              Verse of the day list:{' '}
              <a href="./licenses/verse-of-the-day.txt" target="_blank" rel="noopener">
                AO Lab
              </a>
              . Tamil O.V. (1957) typed by{' '}
              <a href="./licenses/tamil-ov-1957.txt" target="_blank" rel="noopener">
                The Free Bible Foundation
              </a>
              .
            </p>
            <p class="about__version body-small" onClick={tapVersion}>
              Version {__APP_VERSION__}
            </p>
          </div>
        );
      }}
    </Dialog>
  );
}
