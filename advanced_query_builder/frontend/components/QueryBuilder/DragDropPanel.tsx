import React, { useState, useEffect } from 'react';
import FieldSelector from './FieldSelector';
import ResultTable from './ResultTable';
import { fetchTables, fetchColumns } from '../../api/schemaApi';
import { executeQuery } from '../../api/queryApi';

const DragDropPanel: React.FC = () => {
  const [tables, setTables] = useState<any[]>([]);
  const [selectedFields, setSelectedFields] = useState<any[]>([]);
  const [results, setResults] = useState<any[]>([]);

  useEffect(() => {
    fetchTables().then(setTables);
  }, []);

  const runQuery = async () => {
    const sql = buildSQL(selectedFields);
    const res = await executeQuery(sql);
    setResults(res);
  };

  return (
    <div>
      <FieldSelector tables={tables} onChange={setSelectedFields} />
      <button onClick={runQuery}>Run Query</button>
      <ResultTable data={results} />
    </div>
  );
};

export default DragDropPanel;
