import { Transform } from 'class-transformer';

/** Accepts `a&a=b` repeated params or `a,b` and always yields an array. */
export const ToArray = (): PropertyDecorator =>
  Transform(({ value }) => {
    if (value === undefined || value === null || value === '') return undefined;
    const arr = Array.isArray(value) ? value : [value];
    return arr.flatMap((v: unknown) => String(v).split(',')).map((v) => v.trim()).filter(Boolean);
  });

export const ToBoolean = (): PropertyDecorator =>
  Transform(({ value }) => (value === 'true' || value === true ? true : value === 'false' || value === false ? false : value));

export const Trim = (): PropertyDecorator =>
  Transform(({ value }) => (typeof value === 'string' ? value.trim() : value));
