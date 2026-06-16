// backend/utils/cbeBirr.js
// CBE Birr Payment Gateway Integration
const crypto = require('crypto');

class CBEBirrPayment {
    constructor() {
        this.merchantId = process.env.CBE_MERCHANT_ID;
        this.apiKey = process.env.CBE_API_KEY;
        this.secretKey = process.env.CBE_SECRET_KEY;
        this.apiUrl = process.env.CBE_API_URL || 'https://api.cbebirr.com';
        this.callbackUrl = process.env.CBE_CALLBACK_URL || `${process.env.API_URL}/api/payments/cbebirr/callback`;
        this.returnUrl = process.env.CBE_RETURN_URL || `${process.env.CLIENT_URL}/payment/callback`;
    }

    /**
     * Generate a unique order ID
     */
    generateOrderId() {
        return 'CBE' + Date.now().toString(36).toUpperCase() + crypto.randomBytes(4).toString('hex').toUpperCase();
    }

    /**
     * Generate signature for request
     */
    generateSignature(data) {
        const stringToSign = Object.keys(data)
            .sort()
            .map(key => `${key}=${data[key]}`)
            .join('&');

        return crypto
            .createHmac('sha512', this.secretKey || 'test_secret')
            .update(stringToSign)
            .digest('hex');
    }

    /**
     * Initiate payment request
     */
    async initiatePayment({ amount, orderId, description, customerPhone, customerName, bookingId }) {
        const orderReference = orderId || this.generateOrderId();
        const timestamp = Date.now();

        const payload = {
            merchantId: this.merchantId,
            orderId: orderReference,
            amount: parseFloat(amount).toFixed(2),
            currency: 'ETB',
            description: description || 'Lalibela Tourism Booking',
            callbackUrl: this.callbackUrl,
            returnUrl: `${this.returnUrl}?orderId=${orderReference}`,
            timestamp,
            ...(customerPhone && { customerPhone }),
            ...(customerName && { customerName }),
            ...(bookingId && { metadata: JSON.stringify({ bookingId }) })
        };

        const signature = this.generateSignature(payload);

        // Sandbox mode for development
        if (process.env.NODE_ENV !== 'production' || !this.merchantId) {
            console.log('CBE Birr Sandbox Mode - Mock Payment');
            return {
                success: true,
                data: {
                    orderId: orderReference,
                    paymentUrl: `${process.env.CLIENT_URL}/payment/sandbox?ref=${orderReference}&amount=${amount}&provider=cbebirr`,
                    reference: orderReference,
                    expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
                    sandbox: true
                }
            };
        }

        try {
            const response = await fetch(`${this.apiUrl}/v1/payments/create`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Merchant-ID': this.merchantId,
                    'X-API-Key': this.apiKey,
                    'X-Signature': signature
                },
                body: JSON.stringify(payload)
            });

            const result = await response.json();

            if (result.success || result.status === 'success') {
                return {
                    success: true,
                    data: {
                        orderId: orderReference,
                        paymentUrl: result.data?.paymentUrl || result.paymentUrl,
                        reference: result.data?.transactionId || orderReference,
                        rawResponse: result
                    }
                };
            } else {
                return {
                    success: false,
                    error: result.message || result.error || 'Payment initiation failed',
                    code: result.code
                };
            }
        } catch (error) {
            console.error('CBE Birr API error:', error);
            return {
                success: false,
                error: error.message || 'Network error'
            };
        }
    }

    /**
     * Verify callback signature
     */
    verifyCallback(callbackData, signature) {
        const expectedSignature = this.generateSignature(callbackData);
        return signature === expectedSignature;
    }

    /**
     * Query payment status
     */
    async queryPayment(orderId) {
        const timestamp = Date.now();

        const payload = {
            merchantId: this.merchantId,
            orderId,
            timestamp
        };

        const signature = this.generateSignature(payload);

        // Sandbox mode
        if (process.env.NODE_ENV !== 'production' || !this.merchantId) {
            return {
                success: true,
                data: {
                    orderId,
                    status: 'pending',
                    sandbox: true
                }
            };
        }

        try {
            const response = await fetch(`${this.apiUrl}/v1/payments/status`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Merchant-ID': this.merchantId,
                    'X-API-Key': this.apiKey,
                    'X-Signature': signature
                },
                body: JSON.stringify(payload)
            });

            const result = await response.json();

            return {
                success: result.success || result.status === 'success',
                data: result.data || result,
                status: this.mapPaymentStatus(result.data?.status)
            };
        } catch (error) {
            console.error('CBE Birr query error:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Process refund
     */
    async processRefund({ orderId, amount, reason }) {
        const timestamp = Date.now();
        const refundId = 'REF' + Date.now().toString(36).toUpperCase();

        const payload = {
            merchantId: this.merchantId,
            orderId,
            refundId,
            amount: parseFloat(amount).toFixed(2),
            reason: reason || 'Customer requested refund',
            timestamp
        };

        const signature = this.generateSignature(payload);

        // Sandbox mode
        if (process.env.NODE_ENV !== 'production' || !this.merchantId) {
            return {
                success: true,
                data: {
                    refundId,
                    orderId,
                    amount,
                    status: 'processed',
                    sandbox: true
                }
            };
        }

        try {
            const response = await fetch(`${this.apiUrl}/v1/refunds/create`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Merchant-ID': this.merchantId,
                    'X-API-Key': this.apiKey,
                    'X-Signature': signature
                },
                body: JSON.stringify(payload)
            });

            const result = await response.json();

            return {
                success: result.success || result.status === 'success',
                data: result.data || result
            };
        } catch (error) {
            console.error('CBE Birr refund error:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Map CBE Birr status to internal status
     */
    mapPaymentStatus(cbeStatus) {
        const statusMap = {
            'COMPLETED': 'completed',
            'SUCCESS': 'completed',
            'PENDING': 'pending',
            'PROCESSING': 'processing',
            'FAILED': 'failed',
            'CANCELLED': 'failed',
            'REFUNDED': 'refunded'
        };
        return statusMap[cbeStatus?.toUpperCase()] || 'pending';
    }
}

module.exports = new CBEBirrPayment();
