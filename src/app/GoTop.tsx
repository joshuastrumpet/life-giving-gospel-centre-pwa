import { Icon } from './icons';

export function GoTop({ visible, onClick }: { visible: boolean; onClick: () => void }) {
  return (
    <button type="button" class="go-top" aria-label="Go to top" hidden={!visible} onClick={onClick}>
      <Icon name="up" />
    </button>
  );
}
