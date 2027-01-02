import { MessageSquare } from 'lucide-react';
import { useKeyboardStore } from '../store/useKeyboardStore';
import { encodeBuildToHash } from '../utils/share';
import { Menu, MenuItem } from './ui';

const ISSUES = 'https://github.com/GomezJohn111/KeebSim/issues/new';

/** Opens a filled-in GitHub issue. Nothing is sent until the visitor submits it there. */
function report(title: string, prompt: string) {
  // Not getShareUrl: that rewrites the address bar, and a reload would then skip the introduction
  const build = `${window.location.origin}${window.location.pathname}${encodeBuildToHash(useKeyboardStore.getState().getEffectiveConfig())}`;
  const body = `${prompt}\n\n\n---\nBuild: ${build}`;
  window.open(`${ISSUES}?${new URLSearchParams({ title, body })}`, '_blank', 'noopener,noreferrer');
}

export function FeedbackItems() {
  return (
    <>
      <MenuItem id="btn-report-bug" label="Report a bug" onClick={() => report('Bug: ', 'What happened, and what did you expect?')} />
      <MenuItem id="btn-suggest" label="Suggest something" onClick={() => report('Suggestion: ', 'What would you like to see?')} />
    </>
  );
}

export function FeedbackButton({ id = 'btn-feedback', className }: { id?: string; className?: string }) {
  return (
    <Menu id={id} className={className} label="Report a bug or suggest something" align="right" width={264} button={<MessageSquare className="h-4 w-4" />}>
      <FeedbackItems />
      <p className="px-2.5 pb-1.5 pt-1 text-[12px] leading-snug text-subtle">Opens a form on GitHub, where you need a free account to send it.</p>
    </Menu>
  );
}
