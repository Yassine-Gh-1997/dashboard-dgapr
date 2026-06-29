import React from 'react';

interface Props {
  tables: any[];
  onChange: (fields: any[]) => void;
}

const FieldSelector: React.FC<Props> = ({ tables, onChange }) => {
  return <div>{/* Drag & Drop + field checkboxes here */}</div>;
};

export default FieldSelector;
