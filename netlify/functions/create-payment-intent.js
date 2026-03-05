// ZenStudio Store — Stripe Payment Intent Function
// This runs securely on Netlify's servers, never in the browser.
// Your secret key is never exposed to customers.

const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

exports.handler = async function(event, context) {
  // Only allow POST
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method not allowed' }) };
  }

  try {
    const { amount, currency, items, customer } = JSON.parse(event.body);

    if (!amount || amount < 50) {
      return { statusCode: 400, body: JSON.stringify({ error: 'Invalid amount' }) };
    }

    // Create PaymentIntent on Stripe
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount), // amount in pence
      currency: currency || 'gbp',
      automatic_payment_methods: { enabled: true },
      metadata: {
        customer_name: customer?.name || '',
        customer_email: customer?.email || '',
        items: JSON.stringify(items?.map(i => `${i.name} x${i.qty}`) || [])
      },
      receipt_email: customer?.email || undefined,
      description: `ZenStudio Store order — ${items?.map(i => i.name).join(', ')}`
    });

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({ clientSecret: paymentIntent.client_secret })
    };

  } catch (err) {
    console.error('Stripe error:', err.message);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: err.message || 'Payment setup failed' })
    };
  }
};
