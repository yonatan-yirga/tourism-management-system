// backend/utils/telebirr.js
// Telebirr Payment Gateway Integration
const crypto = require('crypto');

class TelebirrPayment {
    constructor() {
        this.appId = process.env.TELEBIRR_APP_ID;
        this.appKey = process.env.TELEBIRR_APP_KEY;
        this.shortCode = process.env.TELEBIRR_SHORT_CODE;
        this.publicKey = process.env.TELEBIRR_PUBLIC_KEY;
        this.apiUrl = process.env.TELEBIRR_API_URL || 'https://api.telebirr.com';
        this.returnUrl = process.env.TELEBIRR_RETURN_URL || `${process.env.CLIENT_URL}/payment/callback`;
        this.notifyUrl = process.env.TELEBIRR_NOTIFY_URL || `${process.env.API_URL}/api/payments/telebirr/callback`;
    }

    /**
     * Generate a unique transaction reference
     */
    generateReference() {
        return 'TLB' + Date.now().toString(36).toUpperCase() + crypto.randomBytes(4).toString('hex').toUpperCase();
    }

    /**
     * Sign the request payload
     */
    signPayload(payload) {
        const sortedPayload = Object.keys(payload)
            .sort()
            .reduce((acc, key) => {
                acc[key] = payload[key];
                return acc;
            }, {});

        const stringToSign = Object.entries(sortedPayload)
            .map(([k, v]) => `${k}=${v}`)
            .join('&');

        // HMAC-SHA256 signature
        const signature = crypto
            .createHmac('sha256', this.appKey)
            .update(stringToSign)
            .digest('hex')
            .toUpperCase();

        return signature;
    }

    /**
     * Encrypt sensitive data using RSA public key
     */
    encryptData(data) {
        if (!this.publicKey) {
            console.warn('Telebirr public key not configured');
            return data;
        }

        try {
            const encrypted = crypto.publicEncrypt(
                {
                    key: this.publicKey,
                    padding: crypto.constants.RSA_PKCS1_PADDING
                },
                Buffer.from(JSON.stringify(data))
            );
            return encrypted.toString('base64');
        } catch (error) {
            console.error('Encryption error:', error);
            return null;
        }
    }

    /**
     * Initiate a payment request
     */
    async initiatePayment({ amount, reference, subject, customerPhone, bookingId }) {
        const timestamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0];
        const nonce = crypto.randomBytes(16).toString('hex');
        const outTradeNo = reference || this.generateReference();

        const payload = {
            appId: this.appId,
            shortCode: this.shortCode,
            outTradeNo,
            subject: subject || 'Lalibela Tourism Booking',
            totalAmount: parseFloat(amount).toFixed(2),
            receiveName: 'Lalibela Tourism',
            returnUrl: this.returnUrl,
            notifyUrl: this.notifyUrl,
            timestamp,
            nonce,
            ...(customerPhone && { msisdn: customerPhone })
        };

        const signature = this.signPayload(payload);

        // In sandbox/development mode, return mock response
        if (process.env.NODE_ENV !== 'production' || !this.appId) {
            console.log('Telebirr Sandbox Mode - Mock Payment');
            return {
                success: true,
                data: {
                    outTradeNo,
                    paymentUrl: `${process.env.CLIENT_URL}/payment/sandbox?ref=${outTradeNo}&amount=${amount}`,
                    reference: outTradeNo,
                    expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
                    sandbox: true
                }
            };
        }

        try {
            const response = await fetch(`${this.apiUrl}/v1/payment/initiate`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-App-Id': this.appId,
                    'X-Signature': signature
                },
                body: JSON.stringify(payload)
            });

            const result = await response.json();

            if (result.code === '200' || result.code === 0) {
                return {
                    success: true,
                    data: {
                        outTradeNo,
                        paymentUrl: result.data?.toPayUrl || result.paymentUrl,
                        reference: outTradeNo,
                        rawResponse: result
                    }
                };
            } else {
                return {
                    success: false,
                    error: result.message || 'Payment initiation failed',
                    code: result.code
                };
            }
        } catch (error) {
            console.error('Telebirr API error:', error);
            return {
                success: false,
                error: error.message || 'Network error'
            };
        }
    }

    /**
     * Verify payment callback
     */
    verifyCallback(callbackData, signature) {
        const expectedSignature = this.signPayload(callbackData);
        return signature === expectedSignature;
    }

    /**
     * Query payment status
     */
    async queryPayment(outTradeNo) {
        const timestamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0];
        const nonce = crypto.randomBytes(16).toString('hex');

        const payload = {
            appId: this.appId,
            shortCode: this.shortCode,
            outTradeNo,
            timestamp,
            nonce
        };

        const signature = this.signPayload(payload);

        // Sandbox mode
        if (process.env.NODE_ENV !== 'production' || !this.appId) {
            return {
                success: true,
                data: {
                    outTradeNo,
                    status: 'pending',
                    sandbox: true
                }
            };
        }

        try {
            const response = await fetch(`${this.apiUrl}/v1/payment/query`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-App-Id': this.appId,
                    'X-Signature': signature
                },
                body: JSON.stringify(payload)
            });

            const result = await response.json();

            return {
                success: result.code === '200' || result.code === 0,
                data: result.data || result,
                status: this.mapPaymentStatus(result.data?.tradeStatus)
            };
        } catch (error) {
            console.error('Telebirr query error:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Map Telebirr status to internal status
     */
    mapPaymentStatus(telebirrStatus) {
        const statusMap = {
            'TRADE_SUCCESS': 'completed',
            'TRADE_CLOSED': 'failed',
            'WAIT_BUYER_PAY': 'pending',
            'TRADE_FINISHED': 'completed'
        };
        return statusMap[telebirrStatus] || 'pending';
    }
}

module.exports = new TelebirrPayment();
