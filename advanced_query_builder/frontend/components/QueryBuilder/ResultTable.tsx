import React from 'react';

interface Props {
  data: any[];
}

const ResultTable: React.FC<Props> = ({ data }) => {
  if (!data.length) return <div>No results</div>;
  const columns = Object.keys(data[0]);
  return (
    <table>
      <thead>
        <tr>{columns.map(c => <th key={c}>{c}</th>)}</tr>
      </thead>
      <tbody>
        {data.map((row, idx) => (
          <tr key={idx}>{columns.map(c => <td key={c}>{row[c]}</td>)}</tr>
        ))}
      </tbody>
    </table>
  );
};

export default ResultTable;
