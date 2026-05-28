const { DataTypes } = require('sequelize');
const sequelize = require('../Database/config');
const Order = require('./order');

const OrderItem = sequelize.define('OrderItem', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  productName: {
    type: DataTypes.STRING,
    allowNull: false,
    field: 'nome_produto'
  },
  image: {
    type: DataTypes.TEXT,
    allowNull: true,
    field: 'imagem'
  },
  price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    field: 'preco'
  },
  quantity: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'quantidade'
  }
}, {
  tableName: 'itens_pedido',
  timestamps: false
});

Order.hasMany(OrderItem, { foreignKey: 'orderId', as: 'items' });
OrderItem.belongsTo(Order, { foreignKey: 'orderId', as: 'order' });

module.exports = OrderItem;
