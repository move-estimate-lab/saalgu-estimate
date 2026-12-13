import React, { Fragment } from 'react';
export function lines(values: readonly string[], prefix = '') {
  return values.length
    ? values.map((value, i) => (
        <Fragment key={i}>
          {i > 0 && <br />}
          {i > 0 && prefix}
          {value}
        </Fragment>
      ))
    : '';
}
