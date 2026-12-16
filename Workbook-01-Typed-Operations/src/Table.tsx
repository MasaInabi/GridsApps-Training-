import type { ReactNode } from 'react'

type Column<T> = { heading: string; render: (row: T) => ReactNode }

export function Table<T extends { id: string }>({ rows, columns, caption }: {
  rows: readonly T[]
  columns: readonly Column<T>[]
  caption: string
}) {
  if (!rows.length) return <p className="muted">No {caption.toLowerCase()} yet.</p>
  return <div className="table-wrap"><table aria-label={caption}>
    <thead><tr>{columns.map(column => <th scope="col" key={column.heading}>{column.heading}</th>)}</tr></thead>
    <tbody>{rows.map(row => <tr key={row.id}>
      {columns.map(column => <td key={column.heading}>{column.render(row)}</td>)}
    </tr>)}</tbody>
  </table></div>
}
