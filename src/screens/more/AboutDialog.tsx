import { Dialog } from '../../app/Dialog';
import { COMMITMENT, HISTORY, MISSION, MOTTO, OVERVIEW, TAGLINE, VISION } from '../../data/about';
import { PopupTitle } from './More';

const paragraphs = (text: string) => text.split('\n\n').map((p) => <p key={p}>{p}</p>);

export function AboutDialog({ onClosed }: { onClosed: () => void }) {
  return (
    <Dialog
      label="About our church"
      wide
      onClosed={onClosed}
      title={
        <>
          <PopupTitle icon="church" title="Life Giving Gospel Centre" text="Neelankarai & Kannagi Nagar Assemblies" class="popup-title__violet" />
          <p class="about__area body-small">ECR & OMR, Chennai, Tamil Nadu, India</p>
        </>
      }
    >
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
      </div>
    </Dialog>
  );
}
