// The shared UI kit (ADR 0017, design guide §5.4 and §6). Colours come only from styles/tokens.css.
// Buttons keep the HTML default type (submit inside a form), as a plain <button> would.
// Two looks: 'press' is the game's chunky outlined button (TV and phones), 'admin' is the plain admin button.
import type { ComponentProps, ReactNode } from 'react';

type Tone = 'primary' | 'danger';

export function Button({ look = 'admin', tone, className, ...rest }:
  ComponentProps<'button'> & { look?: 'press' | 'admin'; tone?: Tone }) {
  const cls = [look === 'press' ? 'press' : 'adm-btn', tone, className].filter(Boolean).join(' ');
  return <button className={cls} {...rest} />;
}

/** An admin card: a panel with a hairline border. `as` keeps the right element (a form, a section). */
export function Card({ as: Tag = 'section', className, children, ...rest }:
  { as?: 'section' | 'form' | 'div'; className?: string; children: ReactNode } & Record<string, unknown>) {
  return <Tag className={['adm-card', className].filter(Boolean).join(' ')} {...rest}>{children}</Tag>;
}

/** One way to say "loading", "that failed" or "nothing here yet", so every screen says it the same way. */
export function State({ kind, children }: { kind: 'loading' | 'error' | 'empty'; children?: ReactNode }) {
  if (kind === 'loading') return <div className="ui-state loading" role="status">{children ?? 'Loading…'}</div>;
  if (kind === 'error') return <div className="ui-state error" role="alert">{children ?? "Couldn't reach the server."}</div>;
  return <div className="ui-state empty">{children}</div>;
}
