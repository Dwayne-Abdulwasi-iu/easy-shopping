import { Router } from 'express';
import { Order } from '../models/Order';
import { AuthenticatedRequest, authenticateToken } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import https from 'https';
import crypto from 'crypto';

const router = Router();

// ============================================
// CURRENCY CONFIGURATION
// ============================================

// Country to currency mapping
const COUNTRY_CURRENCY_MAP: { [key: string]: string } = {
  // Africa
  'NG': 'NGN', 'GH': 'GHS', 'KE': 'KES', 'ZA': 'ZAR', 'EG': 'EGP',
  'TZ': 'TZS', 'UG': 'UGX', 'RW': 'RWF', 'ET': 'ETB', 'MA': 'MAD',
  // Europe
  'GB': 'GBP', 'DE': 'EUR', 'FR': 'EUR', 'IT': 'EUR', 'ES': 'EUR',
  'NL': 'EUR', 'BE': 'EUR', 'AT': 'EUR', 'PT': 'EUR', 'IE': 'EUR',
  // Americas
  'US': 'USD', 'CA': 'CAD', 'MX': 'MXN', 'BR': 'BRL',
  // Asia
  'IN': 'INR', 'CN': 'CNY', 'JP': 'JPY', 'AE': 'AED', 'SG': 'SGD',
  // Oceania
  'AU': 'AUD', 'NZ': 'NZD'
};

// Currency symbols
const CURRENCY_SYMBOLS: { [key: string]: string } = {
  'USD': '$', 'NGN': '₦', 'GBP': '£', 'EUR': '€', 'GHS': 'GH₵',
  'KES': 'KSh', 'ZAR': 'R', 'EGP': 'E£', 'CAD': 'C$', 'AUD': 'A$',
  'INR': '₹', 'JPY': '¥', 'CNY': '¥', 'AED': 'د.إ', 'BRL': 'R$'
};

// Exchange rates cache
let exchangeRatesCache: { [key: string]: number } = {};
let ratesFetchTime = 0;
const RATES_CACHE_DURATION = 60 * 60 * 1000; // 1 hour

// Fetch all exchange rates from USD
async function getExchangeRates(): Promise<{ [key: string]: number }> {
  const now = Date.now();
  
  if (now - ratesFetchTime < RATES_CACHE_DURATION && Object.keys(exchangeRatesCache).length > 0) {
    return exchangeRatesCache;
  }

  return new Promise((resolve) => {
    const options = {
      hostname: 'api.exchangerate-api.com',
      port: 443,
      path: '/v4/latest/USD',
      method: 'GET'
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        try {
          const response = JSON.parse(data);
          if (response.rates) {
            exchangeRatesCache = response.rates;
            exchangeRatesCache['USD'] = 1; // Base currency
            ratesFetchTime = now;
            console.log('💱 Exchange rates updated');
            resolve(exchangeRatesCache);
          } else {
            resolve(exchangeRatesCache);
          }
        } catch (e) {
          console.error('Failed to parse exchange rates:', e);
          resolve(exchangeRatesCache);
        }
      });
    });

    req.on('error', () => resolve(exchangeRatesCache));
    req.setTimeout(5000, () => { req.destroy(); resolve(exchangeRatesCache); });
    req.end();
  });
}

// Convert amount between currencies
async function convertCurrency(amount: number, fromCurrency: string, toCurrency: string): Promise<number> {
  if (fromCurrency === toCurrency) return amount;
  
  const rates = await getExchangeRates();
  const fromRate = rates[fromCurrency];
  const toRate = rates[toCurrency];
  if (!Number.isFinite(fromRate) || fromRate <= 0 || !Number.isFinite(toRate) || toRate <= 0) {
    throw new Error(`Exchange rate unavailable for ${fromCurrency} to ${toCurrency}`);
  }
  
  // Convert to USD first, then to target currency
  const amountInUSD = amount / fromRate;
  return amountInUSD * toRate;
}

// Get currency for country
function getCurrencyForCountry(countryCode: string): string {
  return COUNTRY_CURRENCY_MAP[countryCode?.toUpperCase()] || 'USD';
}

// ============================================
// CURRENCY API ENDPOINT
// ============================================

// Get exchange rates and convert prices for user's location
router.get('/exchange-rates', asyncHandler(async (req: any, res: any) => {
  const { country = 'US', baseCurrency = 'USD' } = req.query;
  
  const rates = await getExchangeRates();
  const userCurrency = getCurrencyForCountry(country);
  const rate = rates[userCurrency];
  const paystackRate = rates.NGN;
  if (!Number.isFinite(rate) || rate <= 0 || !Number.isFinite(paystackRate) || paystackRate <= 0) {
    return res.status(503).json({ error: 'Exchange rates are temporarily unavailable' });
  }
  
  res.json({
    baseCurrency,
    userCurrency,
    userCountry: country,
    rate,
    symbol: CURRENCY_SYMBOLS[userCurrency] || userCurrency,
    paystackCurrency: 'NGN',
    paystackRate,
    supportedCurrencies: Object.keys(CURRENCY_SYMBOLS)
  });
}));

// ============================================
// PAYSTACK INTEGRATION
// ============================================

// Initialize Paystack payment (requires authentication)
router.post('/paystack/initialize', authenticateToken, asyncHandler(async (req: AuthenticatedRequest, res: any) => {
  const { email, orderId, callbackUrl } = req.body;
  
  if (!email || !orderId) {
    return res.status(400).json({ error: 'Email and order ID are required' });
  }

  const paystackSecretKey = process.env.PAYSTACK_SECRET_KEY;
  
  if (!paystackSecretKey) {
    return res.status(500).json({ error: 'Paystack not configured' });
  }

  const order = await Order.findOne({ _id: orderId, user: req.user?.id });
  if (!order) {
    return res.status(404).json({ error: 'Order not found' });
  }
  const amount = Number(order.total);
  if (!Number.isFinite(amount) || amount <= 0) {
    return res.status(400).json({ error: 'Order total must be greater than zero' });
  }
  
  const paystackCurrency = 'NGN';
  const currency = 'USD';
  const convertedAmount = await convertCurrency(amount, currency, paystackCurrency);
  
  // Get the exchange rate for reference
  const rates = await getExchangeRates();
  const exchangeRate = rates[paystackCurrency];

  // Convert to smallest unit (kobo for NGN, pesewas for GHS, cents for others)
  const amountInSmallestUnit = Math.round(convertedAmount * 100);
  const reference = `PSK_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  const params = JSON.stringify({
    email,
    amount: amountInSmallestUnit,
    currency: paystackCurrency,
    channels: ['card'],
    reference,
    callback_url: callbackUrl || `${process.env.FRONTEND_URL}/checkout?verify=paystack&reference=${reference}`,
    metadata: {
      orderId,
      userId: req.user?.id,
      originalAmount: amount,
      originalCurrency: currency,
      paymentCurrency: paystackCurrency,
      conversionRate: exchangeRate
    }
  });

  const options = {
    hostname: 'api.paystack.co',
    port: 443,
    path: '/transaction/initialize',
    method: 'POST',
    headers: {
      Authorization: `Bearer ${paystackSecretKey}`,
      'Content-Type': 'application/json'
    }
  };

  return new Promise((resolve) => {
    const paystackReq = https.request(options, (paystackRes) => {
      let data = '';
      
      paystackRes.on('data', (chunk) => {
        data += chunk;
      });
      
      paystackRes.on('end', () => {
        try {
          const response = JSON.parse(data);
          if (response.status) {
            res.json({
              success: true,
              reference: response.data.reference,
              authorizationUrl: response.data.authorization_url,
              accessCode: response.data.access_code,
              convertedAmount: convertedAmount,
              paymentCurrency: paystackCurrency,
              originalAmount: amount,
              originalCurrency: currency,
              conversionRate: exchangeRate,
              symbol: CURRENCY_SYMBOLS[paystackCurrency] || paystackCurrency
            });
          } else {
            res.status(400).json({ error: response.message || 'Payment initialization failed' });
          }
        } catch (e) {
          res.status(500).json({ error: 'Failed to parse Paystack response' });
        }
        resolve(null);
      });
    });

    paystackReq.on('error', (error) => {
      console.error('Paystack error:', error);
      res.status(500).json({ error: 'Payment service unavailable' });
      resolve(null);
    });

    paystackReq.write(params);
    paystackReq.end();
  });
}));

// Verify Paystack payment (requires authentication)
router.get('/paystack/verify/:reference', authenticateToken, asyncHandler(async (req: AuthenticatedRequest, res: any) => {
  const { reference } = req.params;
  
  const paystackSecretKey = process.env.PAYSTACK_SECRET_KEY;
  
  if (!paystackSecretKey) {
    return res.status(500).json({ error: 'Paystack not configured' });
  }

  const options = {
    hostname: 'api.paystack.co',
    port: 443,
    path: `/transaction/verify/${reference}`,
    method: 'GET',
    headers: {
      Authorization: `Bearer ${paystackSecretKey}`
    }
  };

  return new Promise((resolve) => {
    const paystackReq = https.request(options, (paystackRes) => {
      let data = '';
      
      paystackRes.on('data', (chunk) => {
        data += chunk;
      });
      
      paystackRes.on('end', async () => {
        try {
          const response = JSON.parse(data);
          
          if (response.status && response.data.status === 'success') {
            // Update order if orderId was provided in metadata
            const orderId = response.data.metadata?.orderId;
            if (orderId) {
              await Order.findByIdAndUpdate(orderId, {
                paymentStatus: 'paid',
                paymentReference: reference
              });
            }
            
            res.json({
              success: true,
              message: 'Payment verified successfully',
              data: {
                reference: response.data.reference,
                amount: response.data.amount / 100, // Convert back from kobo
                currency: response.data.currency,
                paidAt: response.data.paid_at,
                channel: response.data.channel,
                customerEmail: response.data.customer.email
              }
            });
          } else {
            res.status(400).json({ 
              success: false, 
              error: 'Payment verification failed',
              status: response.data?.status 
            });
          }
        } catch (e) {
          res.status(500).json({ error: 'Failed to verify payment' });
        }
        resolve(null);
      });
    });

    paystackReq.on('error', (error) => {
      console.error('Paystack verify error:', error);
      res.status(500).json({ error: 'Payment verification service unavailable' });
      resolve(null);
    });

    paystackReq.end();
  });
}));

// Paystack webhook
router.post('/webhooks/paystack', asyncHandler(async (req: any, res: any) => {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  
  if (!secret) {
    return res.status(500).json({ error: 'Paystack not configured' });
  }
  
  // Verify webhook signature
  const hash = crypto.createHmac('sha512', secret)
    .update(JSON.stringify(req.body))
    .digest('hex');
  
  if (hash !== req.headers['x-paystack-signature']) {
    return res.status(400).json({ error: 'Invalid signature' });
  }

  const event = req.body;
  
  if (event.event === 'charge.success') {
    const { reference, metadata } = event.data;
    
    if (metadata?.orderId) {
      await Order.findByIdAndUpdate(metadata.orderId, {
        paymentStatus: 'paid',
        paymentReference: reference
      });
    }
  }
  
  res.status(200).json({ message: 'Webhook received' });
}));

// ============================================
// FLUTTERWAVE INTEGRATION
// ============================================

interface FlutterwaveResponse<T> {
  status: string;
  message?: string;
  data: T;
}

function requestFlutterwave<T>(
  method: 'GET' | 'POST',
  path: string,
  secretKey: string,
  body?: Record<string, unknown>
): Promise<FlutterwaveResponse<T>> {
  return new Promise((resolve, reject) => {
    const request = https.request({
      hostname: 'api.flutterwave.com',
      port: 443,
      path,
      method,
      headers: {
        Authorization: `Bearer ${secretKey}`,
        'Content-Type': 'application/json'
      }
    }, (response) => {
      let data = '';
      response.on('data', (chunk) => {
        data += chunk;
      });
      response.on('end', () => {
        let parsed: FlutterwaveResponse<T>;
        try {
          parsed = JSON.parse(data) as FlutterwaveResponse<T>;
        } catch {
          reject(new Error('Failed to parse Flutterwave response'));
          return;
        }

        if (
          !response.statusCode ||
          response.statusCode < 200 ||
          response.statusCode >= 300 ||
          parsed.status !== 'success'
        ) {
          reject(new Error(parsed.message || 'Flutterwave request failed'));
          return;
        }

        resolve(parsed);
      });
    });

    request.on('error', reject);
    request.setTimeout(15000, () => {
      request.destroy(new Error('Flutterwave request timed out'));
    });
    if (body) {
      request.write(JSON.stringify(body));
    }
    request.end();
  });
}

router.post('/flutterwave/initialize', authenticateToken, asyncHandler(async (req: AuthenticatedRequest, res: any) => {
  const { orderId, callbackUrl } = req.body;
  const secretKey = process.env.FLUTTERWAVE_SECRET_KEY;

  if (!orderId) {
    return res.status(400).json({ error: 'Order ID is required' });
  }
  if (!secretKey) {
    return res.status(503).json({ error: 'Flutterwave is not configured' });
  }

  const order = await Order.findOne({ _id: orderId, user: req.user?.id });
  if (!order) {
    return res.status(404).json({ error: 'Order not found' });
  }
  if (order.paymentStatus === 'paid') {
    return res.status(409).json({ error: 'Order has already been paid' });
  }

  const amount = Number(order.total);
  if (!Number.isFinite(amount) || amount <= 0) {
    return res.status(400).json({ error: 'Order total must be greater than zero' });
  }

  const currency = 'NGN';
  const convertedAmount = Number((await convertCurrency(amount, 'USD', currency)).toFixed(2));
  const reference = `FLW_${Date.now()}_${crypto.randomBytes(8).toString('hex')}`;
  const redirectUrl = callbackUrl || `${process.env.FRONTEND_URL || 'http://localhost:3000'}/checkout?verify=flutterwave`;

  order.paymentReference = reference;
  order.paymentAmount = convertedAmount;
  order.paymentCurrency = currency;
  await order.save();

  let response: FlutterwaveResponse<{ link?: string }>;
  try {
    response = await requestFlutterwave('POST', '/v3/payments', secretKey, {
      tx_ref: reference,
      amount: convertedAmount.toFixed(2),
      currency,
      redirect_url: redirectUrl,
      customer: {
        email: req.user?.email
      },
      meta: {
        orderId: order._id.toString(),
        userId: req.user?.id
      },
      customizations: {
        title: 'Easy Shopping',
        description: `Payment for order ${order._id}`
      }
    });
  } catch (error) {
    console.error('Flutterwave initialization failed:', error);
    return res.status(502).json({ error: 'Flutterwave payment initialization failed' });
  }

  if (!response.data?.link) {
    return res.status(502).json({ error: 'Flutterwave did not return a payment link' });
  }

  return res.json({
    success: true,
    paymentLink: response.data.link
  });
}));

router.get('/flutterwave/verify/:transactionId', authenticateToken, asyncHandler(async (req: AuthenticatedRequest, res: any) => {
  const { transactionId } = req.params;
  const reference = typeof req.query.tx_ref === 'string' ? req.query.tx_ref : '';
  const secretKey = process.env.FLUTTERWAVE_SECRET_KEY;

  if (!/^\d+$/.test(transactionId) || !reference) {
    return res.status(400).json({ error: 'A valid transaction ID and reference are required' });
  }
  if (!secretKey) {
    return res.status(503).json({ error: 'Flutterwave is not configured' });
  }

  const order = await Order.findOne({
    user: req.user?.id,
    paymentReference: reference,
    paymentCurrency: 'NGN'
  });
  const expectedAmount = order?.paymentAmount;
  if (!order || typeof expectedAmount !== 'number' || !Number.isFinite(expectedAmount)) {
    return res.status(404).json({ error: 'Payment order not found' });
  }

  let response: FlutterwaveResponse<{
    status?: string;
    tx_ref?: string;
    currency?: string;
    amount?: number;
  }>;
  try {
    response = await requestFlutterwave(
      'GET',
      `/v3/transactions/${encodeURIComponent(transactionId)}/verify`,
      secretKey
    );
  } catch (error) {
    console.error('Flutterwave verification failed:', error);
    return res.status(502).json({ error: 'Flutterwave payment verification failed' });
  }

  const transaction = response.data;
  const receivedAmount = Number(transaction?.amount);
  if (
    transaction?.status !== 'successful' ||
    transaction.tx_ref !== reference ||
    transaction.currency !== order.paymentCurrency ||
    !Number.isFinite(receivedAmount) ||
    Math.round(receivedAmount * 100) !== Math.round(expectedAmount * 100)
  ) {
    return res.status(400).json({ success: false, error: 'Payment verification failed' });
  }

  order.paymentStatus = 'paid';
  await order.save();

  return res.json({
    success: true,
    orderId: order._id.toString(),
    message: 'Payment verified successfully'
  });
}));


// ============================================
// PAYPAL INTEGRATION
// ============================================

// Get PayPal access token
async function getPayPalAccessToken(): Promise<string> {
  const clientId = process.env.PAYPAL_CLIENT_ID;
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET;
  const isProduction = process.env.NODE_ENV === 'production';
  
  if (!clientId || !clientSecret) {
    throw new Error('PayPal credentials not configured');
  }

  const auth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  const hostname = isProduction ? 'api-m.paypal.com' : 'api-m.sandbox.paypal.com';

  return new Promise((resolve, reject) => {
    const options = {
      hostname,
      port: 443,
      path: '/v1/oauth2/token',
      method: 'POST',
      headers: {
        'Authorization': `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      }
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        try {
          const response = JSON.parse(data);
          if (response.access_token) {
            resolve(response.access_token);
          } else {
            reject(new Error('Failed to get PayPal access token'));
          }
        } catch (e) {
          reject(e);
        }
      });
    });

    req.on('error', reject);
    req.write('grant_type=client_credentials');
    req.end();
  });
}

// Create PayPal order
router.post('/paypal/create-order', authenticateToken, asyncHandler(async (req: AuthenticatedRequest, res: any) => {
  const { amount, currency = 'USD', orderId } = req.body;
  
  if (!amount) {
    return res.status(400).json({ error: 'Amount is required' });
  }

  try {
    const accessToken = await getPayPalAccessToken();
    const isProduction = process.env.NODE_ENV === 'production';
    const hostname = isProduction ? 'api-m.paypal.com' : 'api-m.sandbox.paypal.com';

    const orderData = {
      intent: 'CAPTURE',
      purchase_units: [{
        amount: {
          currency_code: currency,
          value: amount.toFixed(2)
        },
        custom_id: orderId,
        description: 'Easy Shopping Order'
      }],
      application_context: {
        brand_name: 'Easy Shopping',
        landing_page: 'NO_PREFERENCE',
        user_action: 'PAY_NOW',
        return_url: `${process.env.FRONTEND_URL}/checkout?verify=paypal&success=true`,
        cancel_url: `${process.env.FRONTEND_URL}/checkout?verify=paypal&cancelled=true`
      }
    };

    return new Promise((resolve) => {
      const options = {
        hostname,
        port: 443,
        path: '/v2/checkout/orders',
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      };

      const paypalReq = https.request(options, (paypalRes) => {
        let data = '';
        paypalRes.on('data', (chunk) => data += chunk);
        paypalRes.on('end', () => {
          try {
            const response = JSON.parse(data);
            if (response.id) {
              // Find approval URL
              const approvalUrl = response.links?.find((link: any) => link.rel === 'approve')?.href;
              
              res.json({
                success: true,
                orderID: response.id,
                approvalUrl,
                status: response.status
              });
            } else {
              res.status(400).json({ error: response.message || 'Failed to create PayPal order' });
            }
          } catch (e) {
            res.status(500).json({ error: 'Failed to parse PayPal response' });
          }
          resolve(null);
        });
      });

      paypalReq.on('error', (error) => {
        console.error('PayPal error:', error);
        res.status(500).json({ error: 'PayPal service unavailable' });
        resolve(null);
      });

      paypalReq.write(JSON.stringify(orderData));
      paypalReq.end();
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'PayPal configuration error' });
  }
}));

// Capture PayPal payment (after user approves)
router.post('/paypal/capture-order/:orderID', authenticateToken, asyncHandler(async (req: AuthenticatedRequest, res: any) => {
  const { orderID } = req.params;
  
  try {
    const accessToken = await getPayPalAccessToken();
    const isProduction = process.env.NODE_ENV === 'production';
    const hostname = isProduction ? 'api-m.paypal.com' : 'api-m.sandbox.paypal.com';

    return new Promise((resolve) => {
      const options = {
        hostname,
        port: 443,
        path: `/v2/checkout/orders/${orderID}/capture`,
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      };

      const paypalReq = https.request(options, (paypalRes) => {
        let data = '';
        paypalRes.on('data', (chunk) => data += chunk);
        paypalRes.on('end', async () => {
          try {
            const response = JSON.parse(data);
            
            if (response.status === 'COMPLETED') {
              // Update order status
              const customOrderId = response.purchase_units?.[0]?.payments?.captures?.[0]?.custom_id;
              if (customOrderId) {
                await Order.findByIdAndUpdate(customOrderId, {
                  paymentStatus: 'paid',
                  paymentReference: orderID
                });
              }
              
              res.json({
                success: true,
                message: 'Payment captured successfully',
                data: {
                  paypalOrderId: response.id,
                  status: response.status,
                  payer: response.payer,
                  amount: response.purchase_units?.[0]?.payments?.captures?.[0]?.amount
                }
              });
            } else {
              res.status(400).json({ 
                success: false, 
                error: 'Payment capture failed',
                status: response.status 
              });
            }
          } catch (e) {
            res.status(500).json({ error: 'Failed to capture payment' });
          }
          resolve(null);
        });
      });

      paypalReq.on('error', (error) => {
        console.error('PayPal capture error:', error);
        res.status(500).json({ error: 'PayPal service unavailable' });
        resolve(null);
      });

      paypalReq.end();
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'PayPal configuration error' });
  }
}));

// PayPal webhook
router.post('/webhooks/paypal', asyncHandler(async (req: any, res: any) => {
  const event = req.body;
  
  // Handle different PayPal events
  switch (event.event_type) {
    case 'CHECKOUT.ORDER.APPROVED':
      console.log('PayPal order approved:', event.resource.id);
      break;
      
    case 'PAYMENT.CAPTURE.COMPLETED':
      const customId = event.resource.custom_id;
      if (customId) {
        await Order.findByIdAndUpdate(customId, {
          paymentStatus: 'paid',
          paymentReference: event.resource.id
        });
      }
      break;
      
    case 'PAYMENT.CAPTURE.DENIED':
      const deniedCustomId = event.resource.custom_id;
      if (deniedCustomId) {
        await Order.findByIdAndUpdate(deniedCustomId, {
          paymentStatus: 'failed'
        });
      }
      break;
  }
  
  res.status(200).json({ message: 'Webhook received' });
}));


// ============================================
// UTILITY ENDPOINTS
// ============================================

// Get payment configuration (public keys only)
router.get('/config', (req: any, res: any) => {
  res.json({
    paystack: {
      publicKey: process.env.PAYSTACK_PUBLIC_KEY || null,
      enabled: !!process.env.PAYSTACK_SECRET_KEY
    },
    flutterwave: {
      enabled: !!process.env.FLUTTERWAVE_SECRET_KEY
    },
    paypal: {
      clientId: process.env.PAYPAL_CLIENT_ID || null,
      enabled: !!(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET),
      mode: process.env.NODE_ENV === 'production' ? 'live' : 'sandbox'
    }
  });
});

export default router;
