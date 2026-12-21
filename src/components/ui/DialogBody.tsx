import type { HTMLAttributes } from "react";

export function DialogBody({
  className = "",
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return <div {...props} className={`ui-dialog-body ${className}`} />;
}
