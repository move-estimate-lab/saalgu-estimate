import { Button, type ButtonVariant } from './Button';
import { textValue } from '../model/text';

function toolBtn(action: string, text: React.ReactNode, value: string | number, className: string, variant: ButtonVariant) {
  const props = {type: 'button' as const, className, 'data-tool': action, 'data-value': textValue(value)};
  return <Button {...props} variant={variant}>{text}</Button>;
}
const hint = (t: string) => <p className="muted">{textValue(t)}</p>;
export { toolBtn, hint };
