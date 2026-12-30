import { Dialog } from '../../app/Dialog';
import { Icon, type IconName } from '../../app/icons';
import { EMAIL, PHONE, WHATSAPP_URL } from '../../data/church';
import { PopupTitle } from './More';

const WAYS: { kind: string; icon: IconName; name: string; value: string; action: string; href: string }[] = [
  { kind: 'whatsapp', icon: 'chat', name: 'WhatsApp', value: PHONE, action: 'Chat', href: WHATSAPP_URL },
  { kind: 'phone', icon: 'phone', name: 'Phone', value: PHONE, action: 'Call', href: `tel:${PHONE}` },
  { kind: 'email', icon: 'email', name: 'Email', value: EMAIL, action: 'Mail', href: `mailto:${EMAIL}` },
];

export function ContactDialog({ onClosed }: { onClosed: () => void }) {
  return (
    <Dialog
      label="Contact Us"
      closeLabel="Done"
      onClosed={onClosed}
      title={<PopupTitle icon="contact" title="Contact Us" text="Pastoral Office & Enquiries" />}
    >
      <div class="contact">
        <div class="contact__pastor">
          <h3 class="title-small">Pastor Joshua Thangaraj Gnanasekar</h3>
          <p class="body-small">Life Giving Gospel Centre</p>
          <p class="body-small">Neelankarai (ECR) & Kannagi Nagar (OMR), Chennai</p>
        </div>
        {WAYS.map((w) => (
          <a key={w.kind} class={`contact__way contact__way--${w.kind}`} href={w.href} target={w.kind === 'whatsapp' ? '_blank' : undefined} rel="noopener">
            <span class="contact__icon">
              <Icon name={w.icon} />
            </span>
            <span class="contact__text">
              <span class="label-small">{w.name}</span>
              <span class={w.kind === 'email' ? 'body-small clamp-1' : 'body-medium'}>{w.value}</span>
            </span>
            <span class="contact__action label-small">{w.action} →</span>
          </a>
        ))}
      </div>
    </Dialog>
  );
}
