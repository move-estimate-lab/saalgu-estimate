import type { ComponentPropsWithoutRef } from 'react';

export function FeedbackSlot(props: ComponentPropsWithoutRef<'span'>) {
  return <span data-feedback-slot="" {...props} />;
}
