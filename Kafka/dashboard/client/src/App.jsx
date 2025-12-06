import { useEffect, useState } from 'react'
import io from 'socket.io-client'
import Dashboard from './components/Dashboard'
import { TooltipProvider } from "@/components/ui/tooltip"

const socket = io('http://localhost:3001');

function App() {
  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState({
    totalRevenue: 0,
    totalOrders: 0,
    orderStatusCounts: {}
  });

  useEffect(() => {
    socket.on('connect', () => {
      console.log('Connected to WebSocket');
    });

    socket.on('order_event', (order) => {
      console.log('New order:', order);
      setOrders(prev => {
        // Keep only last 100 orders to prevent memory issues
        const newOrders = [...prev, order];
        if (newOrders.length > 100) return newOrders.slice(-100);
        return newOrders;
      });
      setStats(prev => {
        const newStatusCounts = { ...prev.orderStatusCounts };
        newStatusCounts[order.order_status] = (newStatusCounts[order.order_status] || 0) + 1;
        return {
          totalRevenue: prev.totalRevenue + parseFloat(order.total_price),
          totalOrders: prev.totalOrders + 1,
          orderStatusCounts: newStatusCounts
        };
      });
    });

    return () => {
      socket.off('connect');
      socket.off('order_event');
    };
  }, []);

  const resetData = () => {
    setOrders([]);
    setStats({
      totalRevenue: 0,
      totalOrders: 0,
      orderStatusCounts: {}
    });
    socket.emit('reset_offset');
  };

  return (
    <TooltipProvider>
      <Dashboard orders={orders} stats={stats} onReset={resetData} />
    </TooltipProvider>
  )
}

export default App
