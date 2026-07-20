import { createContext, useContext, useState } from 'react';

// Phase 1 ships with a single customer. Add rows here (and in the `customers` table)
// as new customers come on board.
export const CUSTOMERS = [{ id: 'en-sit', label: 'EN-SIT', color: '#1B75BB' }];

const CustomerContext = createContext(null);

export function CustomerProvider({ children }) {
  const [activeCustomer, setActiveCustomer] = useState(CUSTOMERS[0]);

  return (
    <CustomerContext.Provider value={{ customers: CUSTOMERS, activeCustomer, setActiveCustomer }}>
      {children}
    </CustomerContext.Provider>
  );
}

export function useCustomer() {
  return useContext(CustomerContext);
}
