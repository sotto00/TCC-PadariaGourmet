const crypto = require('crypto');
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const sequelize = require('./Database/config');
const User = require('./Models/user');
const Session = require('./Models/session');
const Order = require('./Models/order');
const OrderItem = require('./Models/orderItem');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'madame-croissant-dev-secret';
const TOKEN_EXPIRES_IN = '7d';

app.use(cors());
app.use(express.json());

function sanitizeUser(user) {
    return {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone
    };
}

function tokenHash(token) {
    return crypto.createHash('sha256').update(token).digest('hex');
}

function createToken(user) {
    return jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, {
        expiresIn: TOKEN_EXPIRES_IN
    });
}

function validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function requireFields(body, fields) {
    return fields.filter(field => !String(body[field] || '').trim());
}

async function authMiddleware(req, res, next) {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

    if (!token) {
        return res.status(401).json({ message: 'Faça login para continuar.' });
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        const session = await Session.findOne({
            where: {
                userId: decoded.id,
                tokenHash: tokenHash(token),
                active: true
            }
        });

        if (!session || session.expiresAt < new Date()) {
            return res.status(401).json({ message: 'Sessão expirada. Faça login novamente.' });
        }

        const user = await User.findByPk(decoded.id);
        if (!user) {
            return res.status(401).json({ message: 'Usuário não encontrado.' });
        }

        req.user = user;
        req.token = token;
        next();
    } catch (error) {
        return res.status(401).json({ message: 'Sessão inválida. Faça login novamente.' });
    }
}

app.get('/api/health', (req, res) => {
    res.json({ ok: true, message: 'API Madame Croissant ativa.' });
});

app.post('/api/auth/register', async (req, res) => {
    try {
        const { name, email, phone, password, confirmPassword } = req.body;
        const missing = requireFields(req.body, ['name', 'email', 'phone', 'password', 'confirmPassword']);

        if (missing.length) {
            return res.status(400).json({ message: 'Preencha todos os campos do cadastro.' });
        }

        if (!validateEmail(email)) {
            return res.status(400).json({ message: 'Informe um e-mail válido.' });
        }

        if (password.length < 6) {
            return res.status(400).json({ message: 'A senha deve ter pelo menos 6 caracteres.' });
        }

        if (password !== confirmPassword) {
            return res.status(400).json({ message: 'As senhas não conferem.' });
        }

        const existingUser = await User.findOne({ where: { email } });
        if (existingUser) {
            return res.status(409).json({ message: 'Este e-mail já está cadastrado.' });
        }

        const user = await User.create({
            name: name.trim(),
            email: email.trim().toLowerCase(),
            phone: phone.trim(),
            password: await bcrypt.hash(password, 10)
        });

        const token = createToken(user);
        await Session.create({
            userId: user.id,
            tokenHash: tokenHash(token),
            expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
        });

        return res.status(201).json({
            message: 'Cadastro realizado com sucesso.',
            token,
            user: sanitizeUser(user)
        });
    } catch (error) {
        return res.status(500).json({ message: 'Não foi possível concluir o cadastro.' });
    }
});

app.post('/api/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: 'Informe e-mail e senha.' });
        }

        const user = await User.findOne({ where: { email: email.trim().toLowerCase() } });
        const validPassword = user ? await bcrypt.compare(password, user.password) : false;

        if (!user || !validPassword) {
            return res.status(401).json({ message: 'E-mail ou senha incorretos.' });
        }

        const token = createToken(user);
        await Session.create({
            userId: user.id,
            tokenHash: tokenHash(token),
            expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
        });

        return res.json({
            message: 'Login realizado com sucesso.',
            token,
            user: sanitizeUser(user)
        });
    } catch (error) {
        return res.status(500).json({ message: 'Não foi possível fazer login.' });
    }
});

app.get('/api/auth/me', authMiddleware, (req, res) => {
    res.json({ user: sanitizeUser(req.user) });
});

app.post('/api/auth/logout', authMiddleware, async (req, res) => {
    await Session.update(
        { active: false },
        { where: { userId: req.user.id, tokenHash: tokenHash(req.token) } }
    );

    res.json({ message: 'Logout realizado com sucesso.' });
});

app.get('/api/orders', authMiddleware, async (req, res) => {
    const orders = await Order.findAll({
        where: { userId: req.user.id },
        include: [{ model: OrderItem, as: 'items' }],
        order: [['orderDate', 'DESC']]
    });

    res.json({ orders });
});

app.post('/api/orders', authMiddleware, async (req, res) => {
    const { customer, paymentMethod, items } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ message: 'Adicione produtos ao carrinho.' });
    }

    if (!customer) {
        return res.status(400).json({ message: 'Preencha os dados de entrega.' });
    }

    const missing = requireFields(customer, ['name', 'email', 'phone', 'address', 'zipCode', 'city']);
    if (missing.length || !paymentMethod) {
        return res.status(400).json({ message: 'Preencha todos os campos do checkout.' });
    }

    if (!validateEmail(customer.email)) {
        return res.status(400).json({ message: 'Informe um e-mail válido no checkout.' });
    }

    if (!['pix', 'card', 'cash'].includes(paymentMethod)) {
        return res.status(400).json({ message: 'Forma de pagamento inválida.' });
    }

    const normalizedItems = items.map(item => ({
        productName: String(item.name || '').trim(),
        image: item.image || '',
        price: Number(item.price),
        quantity: Number(item.quantity)
    }));

    const invalidItem = normalizedItems.find(item => !item.productName || item.price <= 0 || item.quantity <= 0);
    if (invalidItem) {
        return res.status(400).json({ message: 'Há um item inválido no carrinho.' });
    }

    const total = normalizedItems.reduce((sum, item) => sum + item.price * item.quantity, 0);

    const order = await sequelize.transaction(async transaction => {
        const createdOrder = await Order.create({
            userId: req.user.id,
            orderDate: new Date(),
            paymentMethod,
            total: total.toFixed(2),
            status: 'Pedido confirmado'
        }, { transaction });

        await OrderItem.bulkCreate(
            normalizedItems.map(item => ({
                ...item,
                orderId: createdOrder.id
            })),
            { transaction }
        );

        return createdOrder;
    });

    const completeOrder = await Order.findByPk(order.id, {
        include: [{ model: OrderItem, as: 'items' }]
    });

    res.status(201).json({
        message: 'Pedido confirmado. Compra realizada com sucesso.',
        order: completeOrder
    });
});

async function iniciar() {
    try {
        await sequelize.authenticate();
        await sequelize.sync();
        app.listen(PORT, () => {
            console.log(`API Madame Croissant rodando em http://localhost:${PORT}`);
        });
    } catch (erro) {
        console.error('Erro ao iniciar o backend:', erro.message);
        process.exit(1);
    }
}

if (require.main === module) {
    iniciar();
}

module.exports = { app, sequelize, iniciar };
