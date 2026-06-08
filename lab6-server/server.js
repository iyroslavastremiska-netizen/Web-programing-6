require('dotenv').config();

const Koa = require('koa');
const Router = require('koa-router');
const bodyParser = require('koa-bodyparser');
const serve = require('koa-static');
const path = require('path');
const { Resend } = require('resend');

const app = new Koa();
const router = new Router();
const resend = new Resend(process.env.RESEND_API_KEY);
const PORT = process.env.PORT || 3000;

// Middleware
app.use(bodyParser());
app.use(serve(path.join(__dirname, 'public')));

// POST /api/contact
router.post('/api/contact', async (ctx) => {
  const { name, email, subject, message } = ctx.request.body;

  // Валідація
  if (!name || !email || !subject || !message) {
    ctx.status = 400;
    ctx.body = { success: false, error: 'Будь ласка, заповніть всі поля.' };
    return;
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    ctx.status = 400;
    ctx.body = { success: false, error: 'Некоректний формат email.' };
    return;
  }

  // Відправка листа через Resend
  try {
    await resend.emails.send({
      from: process.env.FROM_EMAIL,
      to: process.env.TO_EMAIL,
      subject: `[Форма зворотного зв'язку] ${subject}`,
      html: `
        <h2>Нове повідомлення від ${name}</h2>
        <p><strong>Email:</strong> ${email}</p>
        <p><strong>Тема:</strong> ${subject}</p>
        <p><strong>Повідомлення:</strong></p>
        <p>${message}</p>
      `,
    });

    ctx.status = 200;
    ctx.body = { success: true, message: 'Повідомлення успішно відправлено!' };
  } catch (err) {
    console.error('Помилка Resend:', err);
    ctx.status = 500;
    ctx.body = { success: false, error: 'Помилка при відправці листа.' };
  }
});

app.use(router.routes()).use(router.allowedMethods());

app.listen(PORT, () => {
  console.log(`Сервер запущено на http://localhost:${PORT}`);
});