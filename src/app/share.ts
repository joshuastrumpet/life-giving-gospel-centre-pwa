function toast(message: string) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.setAttribute('role', 'status');
  el.textContent = message;
  document.body.append(el);
  setTimeout(() => el.remove(), 2000);
}

/** Opens the phone's share menu, or copies the text where there is none. */
export async function share(title: string, text: string) {
  try {
    if (navigator.share) {
      await navigator.share({ title, text });
    } else {
      await navigator.clipboard.writeText(text);
      toast('Copied');
    }
  } catch {
    // The person closed the share menu.
  }
}
