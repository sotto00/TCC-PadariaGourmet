const { DataTypes } = require('sequelize');
const sequelize = require('../Database/config');
const User = require('./user');

const Order = sequelize.define('Order', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  userId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    field: 'id_cliente'
  },
  orderDate: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'data_pedido'
  },
  paymentMethod: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'forma_pagamento'
  },
  total: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    field: 'valor_total'
  },
  status: {
    type: DataTypes.STRING,
    allowNull: true,
    defaultValue: 'Pedido confirmado'
  }
}, {
  tableName: 'pedidos',
  timestamps: false
});

User.hasMany(Order, { foreignKey: { name: 'userId', field: 'id_cliente' }, as: 'orders' });
Order.belongsTo(User, { foreignKey: { name: 'userId', field: 'id_cliente' }, as: 'user' });

module.exports = Order;
