import * as React from 'react';

/**
 * "See {link} for more" with { link: <a …/> } -> ["See ", <a …/>, " for more"]. Text-only values
 * give a plain string. Names without a value are left as written.
 */
export function renderTemplate(template: string, vars?: Record<string, React.ReactNode>): React.ReactNode {
  if (!vars) return template;
  const parts = template.split(/\{(\w+)\}/);
  if (parts.length === 1) return template;
  const nodes: React.ReactNode[] = [];
  let allText = true;
  parts.forEach((part, index) => {
    if (index % 2 === 0) {
      if (part) nodes.push(part);
      return;
    }
    if (!Object.prototype.hasOwnProperty.call(vars, part)) {
      nodes.push(`{${part}}`);
      return;
    }
    const value = vars[part];
    if (typeof value !== 'string' && typeof value !== 'number') allText = false;
    nodes.push(value);
  });
  if (allText) return nodes.join('');
  return nodes.map((node, index) => <React.Fragment key={index}>{node}</React.Fragment>);
}
