import { textValue } from '../../model/text';
function options(items, current, placeholder, label = (value) => value) {
  return (
    <>
      {placeholder ? <option value="">{placeholder}</option> : ''}
      {items.map((v, _index) => (
        <option key={_index} value={textValue(v)} selected={v === current}>
          {textValue(label(v))}
        </option>
      ))}
    </>
  );
}
export { options };
