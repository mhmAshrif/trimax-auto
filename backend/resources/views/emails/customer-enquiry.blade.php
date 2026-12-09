<h1>New website inquiry</h1>

<p><strong>Name:</strong> {{ $enquiry->name }}</p>
<p><strong>Email:</strong> {{ $enquiry->email }}</p>
<p><strong>Phone:</strong> {{ $enquiry->phone }}</p>
<p><strong>Subject:</strong> {{ $enquiry->subject ?: 'Not provided' }}</p>

@if ($enquiry->product)
    <p><strong>Product:</strong> {{ $enquiry->product->name }}</p>
@endif

<p><strong>Message:</strong></p>
<p>{!! nl2br(e($enquiry->message)) !!}</p>
