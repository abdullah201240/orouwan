import { OrderResponse } from '@/services/orders.service';

interface InvoiceProps {
  order: OrderResponse;
}

// Inline Barcode generator using SVG stripes
function Barcode({ value }: { value: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', marginTop: '4px' }}>
      <svg width="140" height="24" viewBox="0 0 180 35">
        <rect x="0" y="0" width="2" height="35" fill="black" />
        <rect x="4" y="0" width="1" height="35" fill="black" />
        <rect x="7" y="0" width="3" height="35" fill="black" />
        <rect x="12" y="0" width="1" height="35" fill="black" />
        <rect x="15" y="0" width="4" height="35" fill="black" />
        <rect x="21" y="0" width="2" height="35" fill="black" />
        <rect x="25" y="0" width="1" height="35" fill="black" />
        <rect x="28" y="0" width="3" height="35" fill="black" />
        <rect x="33" y="0" width="1" height="35" fill="black" />
        <rect x="36" y="0" width="4" height="35" fill="black" />
        <rect x="42" y="0" width="2" height="35" fill="black" />
        <rect x="46" y="0" width="1" height="35" fill="black" />
        <rect x="49" y="0" width="3" height="35" fill="black" />
        <rect x="54" y="0" width="1" height="35" fill="black" />
        <rect x="57" y="0" width="4" height="35" fill="black" />
        <rect x="63" y="0" width="2" height="35" fill="black" />
        <rect x="67" y="0" width="1" height="35" fill="black" />
        <rect x="70" y="0" width="3" height="35" fill="black" />
        <rect x="75" y="0" width="1" height="35" fill="black" />
        <rect x="78" y="0" width="4" height="35" fill="black" />
        <rect x="84" y="0" width="2" height="35" fill="black" />
        <rect x="88" y="0" width="1" height="35" fill="black" />
        <rect x="91" y="0" width="3" height="35" fill="black" />
        <rect x="96" y="0" width="1" height="35" fill="black" />
        <rect x="99" y="0" width="4" height="35" fill="black" />
        <rect x="105" y="0" width="2" height="35" fill="black" />
        <rect x="109" y="0" width="1" height="35" fill="black" />
        <rect x="112" y="0" width="3" height="35" fill="black" />
        <rect x="117" y="0" width="1" height="35" fill="black" />
        <rect x="120" y="0" width="4" height="35" fill="black" />
        <rect x="126" y="0" width="2" height="35" fill="black" />
        <rect x="130" y="0" width="1" height="35" fill="black" />
        <rect x="133" y="0" width="3" height="35" fill="black" />
        <rect x="138" y="0" width="1" height="35" fill="black" />
        <rect x="141" y="0" width="4" height="35" fill="black" />
        <rect x="147" y="0" width="2" height="35" fill="black" />
        <rect x="151" y="0" width="1" height="35" fill="black" />
        <rect x="154" y="0" width="3" height="35" fill="black" />
        <rect x="159" y="0" width="1" height="35" fill="black" />
        <rect x="162" y="0" width="4" height="35" fill="black" />
        <rect x="168" y="0" width="2" height="35" fill="black" />
        <rect x="172" y="0" width="1" height="35" fill="black" />
        <rect x="175" y="0" width="3" height="35" fill="black" />
      </svg>
      <span style={{ fontSize: '8px', fontFamily: 'monospace', letterSpacing: '2px', marginTop: '2px', color: '#000', fontWeight: 'bold' }}>
        {value}
      </span>
    </div>
  );
}

export function Invoice({ order }: InvoiceProps) {
  const formatCurrency = (amount: number) => {
    return amount.toFixed(2);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  // Number to Words converter for BDT
  const numberToWords = (num: number): string => {
    const val = Math.floor(num);
    if (val === 0) return 'Zero';
    const a = [
      '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
      'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'
    ];
    const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
    const g = ['', 'Thousand', 'Million', 'Billion'];
    
    const convertLessThanThousand = (n: number): string => {
      if (n === 0) return '';
      let temp = '';
      if (n >= 100) {
        temp += a[Math.floor(n / 100)] + ' Hundred ';
        n %= 100;
      }
      if (n >= 20) {
        temp += b[Math.floor(n / 10)] + ' ';
        n %= 10;
      }
      if (n > 0) {
        temp += a[n] + ' ';
      }
      return temp.trim();
    };
    
    const parts = [];
    let integerPart = val;
    while (integerPart > 0) {
      parts.push(integerPart % 1000);
      integerPart = Math.floor(integerPart / 1000);
    }
    
    let result = '';
    for (let i = 0; i < parts.length; i++) {
      if (parts[i] === 0) continue;
      result = convertLessThanThousand(parts[i]) + ' ' + g[i] + ' ' + result;
    }
    return result.trim() + ' Taka Only';
  };

  const itemDetails = order.items.map((item) => {
    const originalPrice = Number(item.price);
    const quantity = item.quantity;
    const actualTotalPrice = Number(item.totalPrice);
    
    // Savings calculation
    const originalTotalPrice = originalPrice * quantity;
    const itemSavings = originalTotalPrice > actualTotalPrice ? (originalTotalPrice - actualTotalPrice) : 0;

    const discountPercent = originalTotalPrice > actualTotalPrice 
      ? Math.round(((originalTotalPrice - actualTotalPrice) / originalTotalPrice) * 100) 
      : 0;

    // Format specs in parenthesises to match ILLIYEEN style
    let specs = '';
    if (item.color || item.size) {
      const specsList = [];
      if (item.color) specsList.push(item.color);
      if (item.size) specsList.push(item.size);
      specs = ` (${specsList.join('/')})`;
    }
    const description = `${item.productName}${item.variantName ? ` - ${item.variantName}` : ''}${specs}`;

    return {
      id: item.id,
      description,
      quantity,
      unitPriceOriginal: originalPrice,
      discountPercent,
      amount: actualTotalPrice,
      itemSavings
    };
  });

  const totalItemsAmount = itemDetails.reduce((acc, item) => acc + item.amount, 0);

  // Shipping calculations
  const shippingCost = Number(order.shippingCost || 0);

  // Coupon discount calculations
  const orderDiscount = Number(order.discount || 0);
  
  const totalSavings = itemDetails.reduce((acc, item) => acc + item.itemSavings, 0) + orderDiscount;

  // Final totals calculations
  const totalPayable = totalItemsAmount + shippingCost;

  const netPayable = totalPayable - orderDiscount;
  const roundedPayable = Math.round(netPayable);
  const paidAmount = Number(order.receivedAmount || 0);
  const totalDue = Math.max(0, roundedPayable - paidAmount);

  const barcodeValue = `${order.orderNumber}`;

  return (
    <div className="invoice-container" style={{ 
      fontFamily: "Arial, Helvetica, sans-serif",
      maxWidth: '740px',
      margin: '0 auto',
      padding: '20px 25px',
      background: '#ffffff',
      color: '#000000',
      lineHeight: '1.35',
      fontSize: '10.5px',
      boxSizing: 'border-box'
    }}>
      {/* Dynamic font and print styles */}
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          html, body {
            width: 210mm;
            background: #ffffff !important;
            color: #000000 !important;
            margin: 0 !important;
            padding: 0 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .invoice-container {
            width: 210mm !important;
            min-height: 297mm !important;
            padding: 8mm 12mm !important;
            margin: 0 auto !important;
            box-sizing: border-box !important;
            background: #ffffff !important;
            box-shadow: none !important;
          }
          @page {
            size: A4 portrait;
            margin: 0 !important;
          }
          .mushak-table th {
            border-top: 1px solid #000000 !important;
            border-bottom: 1px solid #000000 !important;
          }
          .mushak-table tr {
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
        }
        
        .mushak-table th {
          border-top: 1px solid #000000;
          border-bottom: 1px solid #000000;
          color: #000000;
          font-weight: bold;
          font-size: 9.5px;
          padding: 5px 3px;
        }
        
        .mushak-table td {
          padding: 5px 3px;
          vertical-align: top;
        }
      `}} />

      {/* Top Header Banner */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: '10px'
      }}>
        {/* Logo and National Tax Header */}
        <div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', marginBottom: '4px' }}>
            <img src="/Logo-01.png" alt="Orouwan Logo" style={{ height: '28px', width: 'auto', marginBottom: '2px' }} />
          </div>
        </div>

        {/* Website & Tax Reference */}
        <div style={{ textAlign: 'right', fontSize: '9.5px', lineHeight: '1.4' }}>
          <strong>www.orouwan.com</strong>
        </div>
      </div>

      {/* Order Details Header Info */}
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'flex-end',
        marginBottom: '12px'
      }}>
        <div>
          <h2 style={{ fontSize: '13px', fontWeight: 'bold', margin: '0 0 4px 0' }}>Order Details</h2>
          <table style={{ fontSize: '10.5px', borderCollapse: 'collapse' }}>
            <tbody>
              <tr>
                <td style={{ padding: '1px 12px 1px 0' }}>Order Date:</td>
                <td style={{ padding: '1px 0' }}>{formatDate(order.createdAt)}</td>
              </tr>
              <tr>
                <td style={{ padding: '1px 12px 1px 0' }}>Time:</td>
                <td style={{ padding: '1px 0' }}>{formatTime(order.createdAt)}</td>
              </tr>
              <tr>
                <td style={{ padding: '1px 12px 1px 0' }}>Invoice Date:</td>
                <td style={{ padding: '1px 0' }}>{formatDate(order.createdAt)}</td>
              </tr>
              <tr>
                <td style={{ padding: '1px 12px 1px 0' }}>Invoice No:</td>
                <td style={{ padding: '1px 0' }}>{order.orderNumber}</td>
              </tr>
              <tr>
                <td style={{ padding: '1px 12px 1px 0', fontWeight: 'bold' }}>Order No:</td>
                <td style={{ padding: '1px 0', fontWeight: 'bold' }}>{order.orderNumber}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div style={{ textAlign: 'right' }}>
          <h1 style={{ fontSize: '20px', fontWeight: 'bold', margin: '0 0 2px 0' }}>INVOICE</h1>
          <Barcode value={barcodeValue} />
        </div>
      </div>

      {/* Three Column Addresses Section */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1.2fr 1.2fr 1fr',
        gap: '15px',
        borderTop: '1px solid #000000',
        borderBottom: '1px solid #000000',
        padding: '8px 0',
        marginBottom: '12px',
        fontSize: '10.5px',
        lineHeight: '1.35'
      }}>
        {/* Customer Details */}
        <div>
          <h4 style={{ fontWeight: 'bold', margin: '0 0 4px 0' }}>Customer Details</h4>
          <p style={{ margin: '0' }}>{order.customerName}</p>
          <p style={{ margin: '0' }}>{order.customerEmail}</p>
          <p style={{ margin: '2px 0 0 0', fontWeight: 'bold' }}>{order.customerPhone}</p>
        </div>

        {/* Shipping Address */}
        <div>
          <h4 style={{ fontWeight: 'bold', margin: '0 0 4px 0' }}>Shipping Address</h4>
          <p style={{ margin: '0' }}>{order.customerName}</p>
          <p style={{ margin: '0' }}>
            {order.shippingAddress.address}
            {order.shippingAddress.apartment && `, ${order.shippingAddress.apartment}`}
            {order.shippingAddress.shippingZone && `, ${order.shippingAddress.shippingZone}`}
          </p>
          <p style={{ margin: '0' }}>{order.customerPhone}</p>
        </div>

        {/* Delivery Location */}
        <div>
          <h4 style={{ fontWeight: 'bold', margin: '0 0 4px 0' }}>Delivery Location</h4>
          <p style={{ margin: '0' }}>
            {order.shippingAddress.shippingZone === 'dhaka' ? 'Inside Dhaka City - Standard Delivery' : 'Outside Dhaka City - Condition Delivery'}
          </p>
          <p style={{ margin: '2px 0 0 0', color: '#475569', fontSize: '9.5px' }}>
            Orouwan Logistics, Bangladesh
          </p>
        </div>
      </div>

      {/* Items Table & Calculations in One Unified Layout for Perfect Alignment */}
      <div style={{ marginBottom: '12px' }}>
        <table className="mushak-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '9.5px' }}>
          <thead>
            <tr>
              <th style={{ textAlign: 'left', width: '56%' }}>DESCRIPTION</th>
              <th style={{ textAlign: 'center', width: '12%' }}>QUANTITY</th>
              <th style={{ textAlign: 'right', width: '13%' }}>UNIT PRICE</th>
              <th style={{ textAlign: 'center', width: '8%' }}>DISC.(%)</th>
              <th style={{ textAlign: 'right', width: '11%' }}>AMOUNT(BDT)</th>
            </tr>
          </thead>
          <tbody>
            {/* Item Rows */}
            {itemDetails.map((item) => (
              <tr key={item.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                <td style={{ padding: '6px 3px', fontWeight: 'bold', color: '#000000', fontSize: '9.5px' }}>{item.description}</td>
                <td style={{ padding: '6px 3px', textAlign: 'center', color: '#000000' }}>{item.quantity} Unit(s)</td>
                <td style={{ padding: '6px 3px', textAlign: 'right', color: '#000000' }}>{formatCurrency(item.unitPriceOriginal)}</td>
                <td style={{ padding: '6px 3px', textAlign: 'center', color: '#000000' }}>{item.discountPercent}</td>
                <td style={{ padding: '6px 3px', textAlign: 'right', color: '#000000' }}>{formatCurrency(item.amount)}</td>
              </tr>
            ))}

            {/* Spacing Row */}
            <tr>
              <td colSpan={5} style={{ padding: '2px 0' }}></td>
            </tr>
            
            {/* Sub Total */}
            <tr>
              <td colSpan={4} style={{ padding: '3px 0', fontWeight: 'bold', textAlign: 'left' }}>Sub Total</td>
              <td style={{ padding: '3px 0', textAlign: 'right', fontWeight: 'bold' }}>{formatCurrency(totalItemsAmount)}</td>
            </tr>

            {/* Total */}
            <tr>
              <td colSpan={4} style={{ padding: '3px 0', fontWeight: 'bold', textAlign: 'left' }}>Total</td>
              <td style={{ padding: '3px 0', textAlign: 'right', fontWeight: 'bold' }}>{formatCurrency(totalItemsAmount)}</td>
            </tr>

            {/* Shipping Cost */}
            <tr>
              <td colSpan={4} style={{ padding: '3px 0', fontWeight: 'bold', textAlign: 'left' }}>Shipping Cost</td>
              <td style={{ padding: '3px 0', textAlign: 'right', fontWeight: 'bold' }}>{formatCurrency(shippingCost)}</td>
            </tr>

            {/* Total Payable Amount */}
            <tr style={{ borderTop: '1px solid #000000' }}>
              <td colSpan={4} style={{ padding: '4px 3px', fontWeight: 'bold', textAlign: 'left' }}>Total Payable Amount</td>
              <td style={{ padding: '4px 3px', textAlign: 'right', fontWeight: 'bold', fontSize: '10.5px' }}>
                {formatCurrency(totalPayable)}
              </td>
            </tr>

            {/* Coupon Discount */}
            {orderDiscount > 0 && (
              <tr>
                <td colSpan={4} style={{ padding: '3px 0', fontWeight: 'bold', color: '#c2410c', textAlign: 'left' }}>Coupon Discount</td>
                <td style={{ padding: '3px 0', textAlign: 'right', fontWeight: 'bold', color: '#c2410c' }}>-{formatCurrency(orderDiscount)}</td>
              </tr>
            )}

            {/* Net Payable Amount */}
            <tr style={{ borderTop: '1px solid #000000' }}>
              <td colSpan={4} style={{ padding: '4px 3px', fontWeight: 'bold', textAlign: 'left' }}>Net Payable Amount</td>
              <td style={{ padding: '4px 3px', textAlign: 'right', fontWeight: 'bold', fontSize: '10.5px' }}>
                {formatCurrency(netPayable)}
              </td>
            </tr>

            {/* Rounded Payable Amount */}
            <tr>
              <td colSpan={4} style={{ padding: '3px 0', fontWeight: 'bold', textAlign: 'left' }}>Rounded Payable Amount</td>
              <td style={{ padding: '3px 0', textAlign: 'right', fontWeight: 'bold' }}>
                {formatCurrency(roundedPayable)}
              </td>
            </tr>

            {/* Paid Amount */}
            <tr>
              <td colSpan={4} style={{ padding: '3px 0', fontWeight: 'bold', textAlign: 'left' }}>Paid Amount</td>
              <td style={{ padding: '4px 3px', textAlign: 'right', fontWeight: 'bold' }}>
                {formatCurrency(paidAmount)}
              </td>
            </tr>

            {/* Total Due */}
            <tr style={{ borderTop: '1px solid #000000', borderBottom: '1px solid #000000' }}>
              <td colSpan={4} style={{ padding: '4px 3px', fontWeight: 'bold', textAlign: 'left' }}>Total Due</td>
              <td style={{ padding: '4px 3px', textAlign: 'right', fontWeight: 'bold', fontSize: '10.5px' }}>
                {formatCurrency(totalDue)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Savings Info & Payment Stats Grid */}
      <div style={{ marginBottom: '12px', fontSize: '10.5px' }}>
        <div style={{
          borderTop: '1px solid #000000',
          borderBottom: '1px solid #000000',
          padding: '5px 0',
          fontWeight: 'bold',
          marginBottom: '10px'
        }}>
          TOTAL SAVINGS : {formatCurrency(totalSavings)}
        </div>
        
        <table style={{ width: '100%', borderCollapse: 'collapse', borderBottom: '1px solid #000000', marginBottom: '10px' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid #000000' }}>
              <th style={{ textAlign: 'left', padding: '4px 0', fontSize: '9.5px', width: '50%', fontWeight: 'bold' }}>TOTAL DUE</th>
              <th style={{ textAlign: 'left', padding: '4px 0', fontSize: '9.5px', width: '50%', fontWeight: 'bold' }}>PAYMENT STATUS</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style={{ fontSize: '15px', fontWeight: 'bold', padding: '4px 0' }}>
                {formatCurrency(totalDue)}
              </td>
              <td style={{ fontSize: '12px', fontWeight: 'bold', padding: '4px 0', textTransform: 'uppercase' }}>
                {order.paymentStatus}
              </td>
            </tr>
          </tbody>
        </table>
        
        <p style={{ margin: '6px 0 0 0', fontWeight: 'bold' }}>
          In Word: <span style={{ fontWeight: 'normal' }}>{numberToWords(roundedPayable)}</span>
        </p>
      </div>

      {/* Legal & Refund Policies */}
      <div style={{ fontSize: '9.5px', lineHeight: '1.4', marginBottom: '15px' }}>
        <p style={{ margin: '0', fontWeight: 'bold' }}>
          Exchange & Refund Policy:<br />
          <span style={{ fontWeight: 'normal', display: 'block', margin: '2px 0' }}>
            [ ] To report a damaged, or missing product, please share an unboxing video for verification.<br />
            [ ] Exchange or Refund within 7 days from the date of delivery.<br />
            [ ] The product must be unused and intact with tags.<br />
            [ ] No exchange or refund is applicable for products offered at 50% or higher discounts.<br />
            [ ] Additional terms and conditions may apply.
          </span>
        </p>
      </div>

      {/* Footer Contact Info */}
      <div style={{
        borderTop: '1px solid #000000',
        paddingTop: '8px',
        fontSize: '9.5px',
        color: '#000000',
        lineHeight: '1.35'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
          <div>
            ☏ +880 1636-009035 (10:00am - 10:00pm)<br />
            ✉ info@orouwan.com
          </div>
        </div>
        <div style={{ 
          textAlign: 'center', 
          fontWeight: 'bold', 
          fontSize: '9.5px', 
          letterSpacing: '0.05em',
          marginTop: '8px'
        }}>
          THANK YOU FOR CHOOSING OROUWAN
        </div>
      </div>
    </div>
  );
}
