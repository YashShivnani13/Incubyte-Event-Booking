import type { EventCategory, TicketTier } from '../../shared/types.ts';

export type Language = 'en' | 'hi';

export interface TranslationCatalog {
  brand: string;
  languageNameEn: string;
  languageNameHi: string;
  nav: {
    events: string;
    bookings: string;
    adminDashboard: string;
    settings: string;
    signOut: string;
    menu: string;
  };
  settings: {
    title: string;
    subtitle: string;
    languageHeading: string;
    languageDescription: string;
    profileHeading: string;
    displayNameLabel: string;
    emailLabel: string;
    emailLockedHint: string;
    roleLabel: string;
    roleAdmin: string;
    roleUser: string;
    saveProfile: string;
    savingProfile: string;
    profileSavedToast: string;
    sessionHeading: string;
    sessionDescription: string;
    signOutButton: string;
    close: string;
  };
  categories: Record<'all' | EventCategory, string>;
  auth: {
    heroEyebrow: string;
    heroTitle: string;
    heroSubtitle: string;
    pointBrowse: string;
    pointBook: string;
    pointManage: string;
    signInTab: string;
    createAccountTab: string;
    signInHeading: string;
    signInSubheading: string;
    registerHeading: string;
    registerSubheading: string;
    fullNameLabel: string;
    fullNamePlaceholder: string;
    emailLabel: string;
    emailPlaceholder: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    showPassword: string;
    hidePassword: string;
    signInButton: string;
    signingIn: string;
    createAccountButton: string;
    creatingAccount: string;
    adminHint: string;
    curtainSignupTitle: string;
    curtainSignupCopy: string;
    curtainSignupButton: string;
    curtainSigninTitle: string;
    curtainSigninCopy: string;
    curtainSigninButton: string;
    needAccountPrompt: string;
    createOneLink: string;
    alreadyRegisteredPrompt: string;
    signInLink: string;
    passwordRuleLength: string;
    passwordRuleMix: string;
  };
  events: {
    pageTitle: string;
    pageSubtitle: string;
    searchPlaceholder: string;
    dateFromLabel: string;
    dateToLabel: string;
    minPriceLabel: string;
    maxPriceLabel: string;
    resetFilters: string;
    filtersToggle: string;
    seatsLeft: string;
    soldOut: string;
    perTicket: string;
    viewAndBook: string;
    emptyTitle: string;
    emptyBody: string;
    loading: string;
  };
  details: {
    backToEvents: string;
    venueLabel: string;
    dateLabel: string;
    timeLabel: string;
    availableSeatsLabel: string;
    eventCodeLabel: string;
    ticketPriceLabel: string;
    selectTier: string;
    tiers: Record<
      TicketTier,
      {
        name: string;
        perks: string;
        multiplierLabel: string;
      }
    >;
    selectTickets: string;
    decreaseTickets: string;
    increaseTickets: string;
    billHeading: string;
    billTier: string;
    billPricePerTicket: string;
    billTickets: string;
    billSubtotal: string;
    billConvenienceFee: string;
    billFreeLabel: string;
    totalLabel: string;
    bookButton: (count: number) => string;
    bookingInProgress: string;
    bookingSuccess: string;
    soldOutMessage: string;
    pastEventMessage: string;
    notFound: string;
  };
  bookings: {
    pageTitle: string;
    pageSubtitle: string;
    upcomingTab: string;
    pastTab: string;
    cancelledTab: string;
    allTab: string;
    ticketsCount: (count: number) => string;
    tierLabel: string;
    statusConfirmed: string;
    statusCancelled: string;
    cancelBooking: string;
    cancelling: string;
    cancelSuccess: string;
    eventStartedNotice: string;
    viewEvent: string;
    viewEntryQr: string;
    entryQrTitle: string;
    entryQrSubtitle: string;
    entryQrPassId: string;
    entryQrTier: string;
    entryQrAttendee: string;
    entryQrTickets: string;
    entryQrGateInstruction: string;
    closeQr: string;
    emptyTitle: string;
    emptyBody: string;
    browseEventsCta: string;
  };
  admin: {
    pageTitle: string;
    pageSubtitle: string;
    createEvent: string;
    statTotalEvents: string;
    statUpcomingEvents: string;
    statTicketsSold: string;
    statRevenue: string;
    eventsTab: string;
    bookingsTab: string;
    searchEventsPlaceholder: string;
    colEvent: string;
    colCategory: string;
    colDate: string;
    colPrice: string;
    colSeats: string;
    colActions: string;
    editEvent: string;
    adjustSeats: string;
    deleteEvent: string;
    emptyEvents: string;
    emptyBookings: string;
    colAttendee: string;
    colTickets: string;
    colTotal: string;
    colStatus: string;
    modalCreateTitle: string;
    modalEditTitle: string;
    fieldCode: string;
    fieldTitle: string;
    fieldVenue: string;
    fieldCategory: string;
    fieldDate: string;
    fieldPriceInr: string;
    fieldTotalSeats: string;
    fieldDescription: string;
    fieldImageUrl: string;
    cancel: string;
    publishEvent: string;
    saveChanges: string;
    saving: string;
    seatModalTitle: string;
    seatModalSubtitle: (currentAvailable: number, total: number) => string;
    increaseSeatsMode: string;
    decreaseSeatsMode: string;
    seatChangeLabel: string;
    applySeatChange: string;
    deleteConfirmTitle: string;
    deleteConfirmBody: (title: string) => string;
    confirmDelete: string;
    eventCreatedToast: string;
    eventUpdatedToast: string;
    seatsUpdatedToast: string;
    eventDeletedToast: string;
  };
  platformNumbers: {
    heading: string;
    demoNote: string;
    ticketsBookedLabel: string;
    liveShowsLabel: string;
    partnerVenuesLabel: string;
    onTimeEntryLabel: string;
  };
  blogs: {
    heading: string;
    subtitle: string;
    readStory: string;
    closeStory: string;
    stories: Array<{
      id: string;
      category: string;
      readTime: string;
      title: string;
      excerpt: string;
      body: string[];
      imageUrl: string;
    }>;
  };
  footer: {
    tagline: string;
    exploreHeading: string;
    supportHeading: string;
    eventButton: string;
    buyTicketButton: string;
    howToBuyButton: string;
    termsButton: string;
    privacyButton: string;
    writeReviewButton: string;
    copyright: string;
    closeModal: string;
    howToBuyTitle: string;
    howToBuySteps: Array<{ title: string; detail: string }>;
    browseEventsNow: string;
    termsTitle: string;
    termsPoints: string[];
    privacyTitle: string;
    privacyPoints: string[];
    reviewTitle: string;
    reviewSubtitle: string;
    reviewRatingLabel: string;
    reviewNameLabel: string;
    reviewCommentLabel: string;
    reviewCommentPlaceholder: string;
    reviewSubmitButton: string;
    reviewErrorEmpty: string;
    reviewSuccessToast: string;
    reviewSubmittedHeading: string;
    reviewSubmittedBody: string;
  };
  errors: Record<string, string>;
}

export const TRANSLATIONS: Record<Language, TranslationCatalog> = {
  en: {
    brand: 'Stagepass',
    languageNameEn: 'English',
    languageNameHi: 'हिन्दी',
    nav: {
      events: 'Events',
      bookings: 'My Bookings',
      adminDashboard: 'Admin Dashboard',
      settings: 'Settings',
      signOut: 'Sign Out',
      menu: 'Menu',
    },
    settings: {
      title: 'Account Settings',
      subtitle: 'Update your profile information, change interface language, or sign out.',
      languageHeading: 'Preferred Language',
      languageDescription: 'Switch the entire dashboard between English and हिन्दी anytime.',
      profileHeading: 'Profile Information',
      displayNameLabel: 'Full Name',
      emailLabel: 'Email Address',
      emailLockedHint: 'Account email cannot be changed.',
      roleLabel: 'Account Role',
      roleAdmin: 'Administrator',
      roleUser: 'Attendee',
      saveProfile: 'Save Profile',
      savingProfile: 'Saving...',
      profileSavedToast: 'Profile information updated.',
      sessionHeading: 'Session',
      sessionDescription: 'Sign out of your current Stagepass session on this device.',
      signOutButton: 'Sign Out',
      close: 'Close',
    },
    categories: {
      all: 'All',
      concert: 'Concert',
      conference: 'Conference',
      sports: 'Sports',
      theatre: 'Theatre',
    },
    auth: {
      heroEyebrow: 'Event Ticket Booking',
      heroTitle: 'Reserve verified seats for concerts, summits, matches, and theatre.',
      heroSubtitle:
        'Browse upcoming shows, book multiple tickets with live seat availability, or manage event capacity from a dedicated organizer dashboard.',
      pointBrowse: 'Search upcoming events by category, date, or INR budget',
      pointBook: 'Book multiple seats instantly and cancel before showtime',
      pointManage: 'Admin console to create events and adjust seat capacity',
      signInTab: 'Sign In',
      createAccountTab: 'Create Account',
      signInHeading: 'Welcome Back',
      signInSubheading: 'Sign in with your user or administrator credentials',
      registerHeading: 'Create Account',
      registerSubheading: 'Register as an attendee to book and manage tickets',
      fullNameLabel: 'Full Name',
      fullNamePlaceholder: 'Aarav Mehta',
      emailLabel: 'Email Address',
      emailPlaceholder: 'you@example.com',
      passwordLabel: 'Password',
      passwordPlaceholder: 'Enter password',
      showPassword: 'Show password',
      hidePassword: 'Hide password',
      signInButton: 'Sign In',
      signingIn: 'Signing in...',
      createAccountButton: 'Create Account',
      creatingAccount: 'Creating account...',
      adminHint: 'Administrators are routed automatically to the Admin Dashboard upon sign-in.',
      curtainSignupTitle: 'New to Stagepass?',
      curtainSignupCopy:
        'Create an attendee account in seconds to track live seat availability and reserve multiple tickets.',
      curtainSignupButton: 'Sign Up',
      curtainSigninTitle: 'Already registered?',
      curtainSigninCopy:
        'Sign in with your Stagepass credentials to manage upcoming reservations or open the admin console.',
      curtainSigninButton: 'Sign In',
      needAccountPrompt: 'Need an account?',
      createOneLink: 'Create one',
      alreadyRegisteredPrompt: 'Already registered?',
      signInLink: 'Sign in',
      passwordRuleLength: 'At least 6 characters',
      passwordRuleMix: 'Includes letters & numbers',
    },
    events: {
      pageTitle: 'Upcoming Events',
      pageSubtitle: 'Live seat counts in real time with instant multi-ticket booking.',
      searchPlaceholder: 'Search by event title, venue, or code...',
      dateFromLabel: 'From Date',
      dateToLabel: 'To Date',
      minPriceLabel: 'Min Price (₹)',
      maxPriceLabel: 'Max Price (₹)',
      resetFilters: 'Reset Filters',
      filtersToggle: 'Filters',
      seatsLeft: 'seats left',
      soldOut: 'Sold Out',
      perTicket: 'per ticket',
      viewAndBook: 'View & Book',
      emptyTitle: 'No matching upcoming events',
      emptyBody: 'Try adjusting your search keywords, category, date range, or price filter.',
      loading: 'Loading upcoming events...',
    },
    details: {
      backToEvents: 'Back to Events',
      venueLabel: 'Venue',
      dateLabel: 'Date',
      timeLabel: 'Time',
      availableSeatsLabel: 'Available Seats',
      eventCodeLabel: 'Event Code',
      ticketPriceLabel: 'Ticket Price',
      selectTier: 'Select Ticket Tier',
      tiers: {
        silver: {
          name: 'Silver Standard',
          perks: 'General seating & digital QR entry pass',
          multiplierLabel: 'Base Price',
        },
        gold: {
          name: 'Gold Prime',
          perks: 'Mid-arena reserved view & priority check-in lane',
          multiplierLabel: '1.5x',
        },
        vip: {
          name: 'VIP Lounge',
          perks: 'Front-row stage zone, lounge access & express gate',
          multiplierLabel: '2.2x',
        },
      },
      selectTickets: 'Select Tickets',
      decreaseTickets: 'Decrease tickets',
      increaseTickets: 'Increase tickets',
      billHeading: 'Booking Bill Summary',
      billTier: 'Selected Tier',
      billPricePerTicket: 'Price per ticket',
      billTickets: 'Tickets',
      billSubtotal: 'Subtotal',
      billConvenienceFee: 'Platform & QR Pass Fee',
      billFreeLabel: 'Free',
      totalLabel: 'Total Payable',
      bookButton: (count) => `Book ${count} ${count === 1 ? 'Ticket' : 'Tickets'}`,
      bookingInProgress: 'Confirming booking...',
      bookingSuccess: 'Tickets booked! Opening your bookings.',
      soldOutMessage: 'All seats for this event have been booked.',
      pastEventMessage: 'Booking is closed because this event has already started.',
      notFound: 'Event could not be found.',
    },
    bookings: {
      pageTitle: 'My Bookings',
      pageSubtitle: 'Review your confirmed tickets, view your Entry QR pass, or cancel before showtime.',
      upcomingTab: 'Upcoming',
      pastTab: 'Past',
      cancelledTab: 'Cancelled',
      allTab: 'All',
      ticketsCount: (count) => `${count} ${count === 1 ? 'ticket' : 'tickets'}`,
      tierLabel: 'Tier',
      statusConfirmed: 'Confirmed',
      statusCancelled: 'Cancelled',
      cancelBooking: 'Cancel Booking',
      cancelling: 'Cancelling...',
      cancelSuccess: 'Booking cancelled and seats restored.',
      eventStartedNotice: 'Cancellation closed (event started)',
      viewEvent: 'View Event',
      viewEntryQr: 'Entry QR',
      entryQrTitle: 'Digital Entry Pass',
      entryQrSubtitle: 'Present this QR pass at the venue entrance gate for fast verification.',
      entryQrPassId: 'Pass ID',
      entryQrTier: 'Ticket Tier',
      entryQrAttendee: 'Attendee',
      entryQrTickets: 'Admits',
      entryQrGateInstruction: 'Keep brightness up while scanning at the entry gate.',
      closeQr: 'Close Pass',
      emptyTitle: 'No bookings found',
      emptyBody: 'Explore upcoming events to book your first tickets.',
      browseEventsCta: 'Browse Upcoming Events',
    },
    admin: {
      pageTitle: 'Admin Dashboard',
      pageSubtitle: 'Create events, adjust seat inventory up or down, and monitor ticket bookings.',
      createEvent: 'Create Event',
      statTotalEvents: 'Total Events',
      statUpcomingEvents: 'Upcoming Events',
      statTicketsSold: 'Tickets Sold',
      statRevenue: 'Confirmed Revenue',
      eventsTab: 'Events Management',
      bookingsTab: 'All Bookings',
      searchEventsPlaceholder: 'Filter events by name, venue, or code...',
      colEvent: 'Event',
      colCategory: 'Category',
      colDate: 'Schedule',
      colPrice: 'Price',
      colSeats: 'Available / Total',
      colActions: 'Actions',
      editEvent: 'Edit Event',
      adjustSeats: 'Adjust Seats',
      deleteEvent: 'Delete Event',
      emptyEvents: 'No events match your search.',
      emptyBookings: 'No bookings have been placed yet.',
      colAttendee: 'Attendee',
      colTickets: 'Tickets',
      colTotal: 'Amount',
      colStatus: 'Status',
      modalCreateTitle: 'Create Event',
      modalEditTitle: 'Update Event Information',
      fieldCode: 'Event Code',
      fieldTitle: 'Event Title',
      fieldVenue: 'Venue',
      fieldCategory: 'Category',
      fieldDate: 'Date & Time',
      fieldPriceInr: 'Ticket Price (₹)',
      fieldTotalSeats: 'Total Seats',
      fieldDescription: 'Description',
      fieldImageUrl: 'Image URL (optional)',
      cancel: 'Cancel',
      publishEvent: 'Publish Event',
      saveChanges: 'Save Changes',
      saving: 'Saving...',
      seatModalTitle: 'Increase or Decrease Seats',
      seatModalSubtitle: (avail, total) =>
        `Current inventory: ${avail} available out of ${total} total seats.`,
      increaseSeatsMode: 'Increase Seats',
      decreaseSeatsMode: 'Decrease Seats',
      seatChangeLabel: 'Seat Change Count',
      applySeatChange: 'Apply Seat Change',
      deleteConfirmTitle: 'Delete Event',
      deleteConfirmBody: (title) =>
        `Are you sure you want to delete "${title}"? Events with active confirmed bookings cannot be deleted.`,
      confirmDelete: 'Confirm Delete',
      eventCreatedToast: 'Event published successfully.',
      eventUpdatedToast: 'Event details updated.',
      seatsUpdatedToast: 'Seat capacity updated.',
      eventDeletedToast: 'Event deleted.',
    },
    platformNumbers: {
      heading: 'Our Platform in Numbers',
      demoNote: 'Note: The figures below are demo numbers shown for illustration.',
      ticketsBookedLabel: 'Tickets Booked',
      liveShowsLabel: 'Live Shows Hosted',
      partnerVenuesLabel: 'Partner Venues',
      onTimeEntryLabel: 'Smooth Check-In Rate',
    },
    blogs: {
      heading: 'Blogs & Stories',
      subtitle: 'Venue guides, artist spotlights, and practical tips for live event attendees.',
      readStory: 'Read Story',
      closeStory: 'Close',
      stories: [
        {
          id: 'acoustic-sound-stages',
          category: 'Concerts',
          readTime: '4 min read',
          title: 'How Open-Air Amphitheatres Shape Acoustic Night Performances',
          excerpt:
            'A behind-the-scenes look at stage calibration, string acoustics, and choosing the best seating zone for evening concerts.',
          body: [
            'Open-air venues like Mumbai’s Jio World Garden rely on directional line-array speakers and time-aligned delay towers so every listener—from front-row seats to lawn enclosures—hears balanced vocals and strings.',
            'Before doors open, sound engineers walk the full seating grid during sunset soundcheck to tune out wind reflections and preserve vocal clarity.',
            'For the best acoustic experience, arrive 30 minutes early, review your venue gate on your Stagepass booking receipt, and pick central gallery blocks when booking multiple group tickets.',
          ],
          imageUrl: '/src/assets/images/event_concert_live_1797013786310.jpg',
        },
        {
          id: 'engineering-summits-guide',
          category: 'Conferences',
          readTime: '3 min read',
          title: 'Making the Most of Full-Day Tech & Architecture Summits',
          excerpt:
            'From multi-track scheduling to live Q&A sessions, here is how attendees plan high-impact conference days.',
          body: [
            'Modern engineering conferences pack keynotes, hands-on reliability workshops, and hallway networking into a single day.',
            'Reserving group seats together helps teams split across parallel tracks and regroup during lunch briefings to share notes.',
            'Keep your event code handy at registration desks for fast badge pickup and instant entry.',
          ],
          imageUrl: '/src/assets/images/event_tech_conference_1797013787825.jpg',
        },
        {
          id: 'contemporary-stage-theatre',
          category: 'Theatre',
          readTime: '5 min read',
          title: 'Inside Intimate Black-Box & Proscenium Theatre Revival',
          excerpt:
            'Why bilingual Hindi and English stage productions are drawing packed weekend houses across Indian cultural venues.',
          body: [
            'Intimate stages bring audiences within meters of live performers, turning subtle lighting cues and dialogue into a shared experience.',
            'Because theatre capacities are intentionally smaller—often under 120 seats—tracking live seat inventory helps friends book adjacent seats before shows sell out.',
            'If plans change unexpectedly, Stagepass lets you cancel confirmed bookings anytime before curtain rise so seats return immediately to fellow theatregoers.',
          ],
          imageUrl: '/src/assets/images/event_theatre_stage_1797013788066.jpg',
        },
      ],
    },
    footer: {
      tagline: 'Verified live event discovery, multi-ticket booking, and transparent seat inventory.',
      exploreHeading: 'Explore',
      supportHeading: 'Support & Policies',
      eventButton: 'Events',
      buyTicketButton: 'Buy a Ticket',
      howToBuyButton: 'How to Buy a Ticket',
      termsButton: 'Terms & Conditions',
      privacyButton: 'Privacy Policy',
      writeReviewButton: 'Write a Review',
      copyright: '© 2026 Stagepass. All rights reserved.',
      closeModal: 'Close',
      howToBuyTitle: 'How to Buy a Ticket on Stagepass',
      howToBuySteps: [
        {
          title: '01. Browse & Filter Upcoming Events',
          detail:
            'Use the search bar, category tabs, date range, and INR price filters on Upcoming Events to find the show you want.',
        },
        {
          title: '02. Choose Your Ticket Quantity',
          detail:
            'Open any event card to view live available seats, select 1 or more tickets, and check the exact INR total.',
        },
        {
          title: '03. Confirm & Manage Anytime',
          detail:
            'Click Book Tickets to lock in your seats immediately. You can review or cancel confirmed bookings in My Bookings before the event starts.',
        },
      ],
      browseEventsNow: 'Browse Upcoming Events',
      termsTitle: 'Terms & Conditions',
      termsPoints: [
        'All ticket bookings deduct seats from live event availability in real time at confirmation.',
        'Confirmed bookings can be cancelled by the ticket holder anytime before the scheduled event start time.',
        'Once an event begins or has passed, ticket cancellations are closed and seats cannot be refunded.',
        'Organizers reserve the right to update venue, timing, or seat capacity through the Stagepass console.',
      ],
      privacyTitle: 'Privacy Policy',
      privacyPoints: [
        'Stagepass stores only the account details required for authentication and ticket reservations (name, email, and role).',
        'Passwords are never saved in plain text; they are salted and hashed securely on the server.',
        'Your personal booking history is visible only to your authenticated account and event administrators.',
        'No sensitive API secrets or private credentials are ever exposed in browser storage or client bundles.',
      ],
      reviewTitle: 'Write a Review',
      reviewSubtitle: 'Share your experience booking events and tickets on Stagepass.',
      reviewRatingLabel: 'Your Rating',
      reviewNameLabel: 'Your Name',
      reviewCommentLabel: 'Review Feedback',
      reviewCommentPlaceholder: 'Tell us what worked well or what we can improve...',
      reviewSubmitButton: 'Submit Review',
      reviewErrorEmpty: 'Please write a short review before submitting.',
      reviewSuccessToast: 'Thank you! Your review has been recorded.',
      reviewSubmittedHeading: 'Thank you for your review!',
      reviewSubmittedBody: 'Your feedback helps us improve live event booking for everyone.',
    },
    errors: {
      NAME_REQUIRED: 'Full name is required.',
      NAME_INVALID: 'Full name must be between 2 and 100 characters.',
      EMAIL_REQUIRED: 'Email address is required.',
      INVALID_EMAIL: 'Please enter a valid email address.',
      PASSWORD_REQUIRED: 'Password is required.',
      WEAK_PASSWORD: 'Password must be at least 6 characters with letters and numbers.',
      EMAIL_IN_USE: 'An account with this email already exists.',
      INVALID_CREDENTIALS: 'Invalid email or password.',
      UNAUTHORIZED: 'Please sign in to continue.',
      FORBIDDEN: 'You do not have permission to perform this action.',
      EVENT_NOT_FOUND: 'Event not found.',
      BOOKING_NOT_FOUND: 'Booking not found.',
      EVENT_CODE_INVALID: 'Event code must be 2–32 uppercase letters, numbers, or hyphens.',
      EVENT_CODE_EXISTS: 'An event with this code already exists.',
      TITLE_INVALID: 'Event title must be between 2 and 120 characters.',
      VENUE_INVALID: 'Venue must be between 2 and 140 characters.',
      CATEGORY_INVALID: 'Please select a valid category.',
      DESCRIPTION_INVALID: 'Description must be between 4 and 1000 characters.',
      DATE_INVALID: 'Please provide a valid date and time.',
      PRICE_INVALID: 'Ticket price must be a non-negative INR amount.',
      SEATS_INVALID: 'Total seats must be a whole number of at least 1.',
      SEAT_DELTA_INVALID: 'Seat change must be a whole number greater than 0.',
      INSUFFICIENT_SEATS_TO_REDUCE: 'Cannot decrease seats below already booked tickets.',
      TICKET_COUNT_INVALID: 'Select at least 1 whole ticket.',
      TIER_INVALID: 'Please select a valid ticket tier.',
      INSUFFICIENT_SEATS: 'Requested tickets exceed available seats.',
      PAST_EVENT: 'Booking is unavailable because this event has already passed.',
      EVENT_ALREADY_STARTED: 'Cannot cancel a booking after the event has started.',
      ALREADY_CANCELLED: 'This booking has already been cancelled.',
      HAS_CONFIRMED_BOOKINGS: 'Cannot delete an event that still has confirmed bookings.',
      IMAGE_URL_INVALID: 'Image URL must start with https:// or http://.',
      INTERNAL_ERROR: 'Something went wrong. Please try again.',
    },
  },
  hi: {
    brand: 'स्टेजपास',
    languageNameEn: 'English',
    languageNameHi: 'हिन्दी',
    nav: {
      events: 'कार्यक्रम',
      bookings: 'मेरी बुकिंग',
      adminDashboard: 'एडमिन डैशबोर्ड',
      settings: 'सेटिंग्स',
      signOut: 'लॉग आउट',
      menu: 'मेनू',
    },
    settings: {
      title: 'खाता सेटिंग्स',
      subtitle: 'अपनी प्रोफ़ाइल जानकारी अपडेट करें, भाषा बदलें या लॉग आउट करें।',
      languageHeading: 'पसंदीदा भाषा',
      languageDescription: 'पूरे डैशबोर्ड को कभी भी English और हिन्दी के बीच बदलें।',
      profileHeading: 'प्रोफ़ाइल जानकारी',
      displayNameLabel: 'पूरा नाम',
      emailLabel: 'ईमेल पता',
      emailLockedHint: 'खाते का ईमेल पता बदला नहीं जा सकता।',
      roleLabel: 'खाता भूमिका',
      roleAdmin: 'एडमिन (Admin)',
      roleUser: 'उपयोगकर्ता (Attendee)',
      saveProfile: 'प्रोफ़ाइल सहेजें',
      savingProfile: 'सहेजा जा रहा है...',
      profileSavedToast: 'प्रोफ़ाइल जानकारी अपडेट हो गई।',
      sessionHeading: 'सत्र (Session)',
      sessionDescription: 'इस डिवाइस पर अपने वर्तमान स्टेजपास सत्र से लॉग आउट करें।',
      signOutButton: 'लॉग आउट करें',
      close: 'बंद करें',
    },
    categories: {
      all: 'सभी',
      concert: 'संगीत कार्यक्रम',
      conference: 'सम्मेलन',
      sports: 'खेल',
      theatre: 'नाट्य / थियेटर',
    },
    auth: {
      heroEyebrow: 'इवेंट टिकट बुकिंग सिस्टम',
      heroTitle: 'संगीत, सम्मेलन, खेल और थियेटर कार्यक्रमों के टिकट आसानी से बुक करें।',
      heroSubtitle:
        'आगामी कार्यक्रम खोजें, लाइव सीट उपलब्धता के साथ एक से अधिक टिकट बुक करें, या एडमिन डैशबोर्ड से कार्यक्रम और सीटें प्रबंधित करें।',
      pointBrowse: 'श्रेणी, तारीख और बजट के अनुसार आगामी कार्यक्रम खोजें',
      pointBook: 'एक से अधिक टिकट बुक करें और शुरू होने से पहले रद्द करें',
      pointManage: 'कार्यक्रम बनाने और सीटें बढ़ाने/घटाने के लिए एडमिन नियंत्रण',
      signInTab: 'लॉग इन',
      createAccountTab: 'नया खाता',
      signInHeading: 'वापसी पर स्वागत है',
      signInSubheading: 'अपने यूज़र या एडमिन खाते से लॉग इन करें',
      registerHeading: 'नया खाता बनाएं',
      registerSubheading: 'टिकट बुक करने के लिए अपना यूज़र खाता पंजीकृत करें',
      fullNameLabel: 'पूरा नाम',
      fullNamePlaceholder: 'आरव मेहता',
      emailLabel: 'ईमेल पता',
      emailPlaceholder: 'you@example.com',
      passwordLabel: 'पासवर्ड',
      passwordPlaceholder: 'पासवर्ड दर्ज करें',
      showPassword: 'पासवर्ड दिखाएं',
      hidePassword: 'पासवर्ड छिपाएं',
      signInButton: 'लॉग इन करें',
      signingIn: 'लॉग इन हो रहा है...',
      createAccountButton: 'खाता बनाएं',
      creatingAccount: 'खाता बन रहा है...',
      adminHint: 'एडमिन लॉग इन करने पर सीधे एडमिन डैशबोर्ड खुलता है।',
      curtainSignupTitle: 'स्टेजपास पर नए हैं?',
      curtainSignupCopy:
        'लाइव सीट उपलब्धता देखने और एक साथ कई टिकट बुक करने के लिए कुछ ही सेकंड में नया खाता बनाएं।',
      curtainSignupButton: 'नया खाता बनाएं',
      curtainSigninTitle: 'पहले से खाता है?',
      curtainSigninCopy:
        'अपनी बुक की गई टिकट देखने, आगामी कार्यक्रम खोजने या एडमिन डैशबोर्ड खोलने के लिए लॉग इन करें।',
      curtainSigninButton: 'लॉग इन',
      needAccountPrompt: 'नया खाता चाहिए?',
      createOneLink: 'अभी बनाएं',
      alreadyRegisteredPrompt: 'पहले से पंजीकृत हैं?',
      signInLink: 'लॉग इन करें',
      passwordRuleLength: 'कम से कम 6 अक्षर',
      passwordRuleMix: 'अक्षर और अंक दोनों शामिल हों',
    },
    events: {
      pageTitle: 'आगामी कार्यक्रम',
      pageSubtitle: 'लाइव सीट उपलब्धता के साथ तुरंत एक से अधिक टिकट बुक करें।',
      searchPlaceholder: 'कार्यक्रम का नाम, स्थान या कोड खोजें...',
      dateFromLabel: 'प्रारंभ तिथि',
      dateToLabel: 'अंतिम तिथि',
      minPriceLabel: 'न्यूनतम मूल्य (₹)',
      maxPriceLabel: 'अधिकतम मूल्य (₹)',
      resetFilters: 'फ़िल्टर रीसेट करें',
      filtersToggle: 'फ़िल्टर',
      seatsLeft: 'सीटें शेष',
      soldOut: 'हाउसफुल',
      perTicket: 'प्रति टिकट',
      viewAndBook: 'विवरण और बुकिंग',
      emptyTitle: 'कोई मिलता-जुलता कार्यक्रम नहीं मिला',
      emptyBody: 'खोज शब्द, श्रेणी, तारीख या मूल्य फ़िल्टर बदलकर पुनः प्रयास करें।',
      loading: 'आगामी कार्यक्रम लोड हो रहे हैं...',
    },
    details: {
      backToEvents: 'कार्यक्रमों पर वापस जाएं',
      venueLabel: 'स्थान',
      dateLabel: 'तारीख',
      timeLabel: 'समय',
      availableSeatsLabel: 'उपलब्ध सीटें',
      eventCodeLabel: 'इवेंट कोड',
      ticketPriceLabel: 'टिकट मूल्य',
      selectTier: 'टिकट श्रेणी (Tier) चुनें',
      tiers: {
        silver: {
          name: 'सिल्वर स्टैंडर्ड',
          perks: 'सामान्य सीट और डिजिटल QR एंट्री पास',
          multiplierLabel: 'आधार मूल्य',
        },
        gold: {
          name: 'गोल्ड प्राइम',
          perks: 'मध्य क्षेत्र की आरक्षित सीट और प्राथमिकता प्रवेश',
          multiplierLabel: '1.5x',
        },
        vip: {
          name: 'VIP लाउंज',
          perks: 'प्रथम पंक्ति मंच दृश्य, लाउंज और तेज़ प्रवेश द्वार',
          multiplierLabel: '2.2x',
        },
      },
      selectTickets: 'टिकट चुनें',
      decreaseTickets: 'टिकट कम करें',
      increaseTickets: 'टिकट बढ़ाएं',
      billHeading: 'बुकिंग बिल विवरण',
      billTier: 'चयनित श्रेणी',
      billPricePerTicket: 'प्रति टिकट मूल्य',
      billTickets: 'टिकट संख्या',
      billSubtotal: 'उप-योग',
      billConvenienceFee: 'प्लेटफ़ॉर्म और QR पास शुल्क',
      billFreeLabel: 'निःशुल्क',
      totalLabel: 'कुल देय राशि',
      bookButton: (count) => `${count} टिकट बुक करें`,
      bookingInProgress: 'बुकिंग की पुष्टि हो रही है...',
      bookingSuccess: 'टिकट सफलतापूर्वक बुक हो गए! आपकी बुकिंग खुल रही है।',
      soldOutMessage: 'इस कार्यक्रम की सभी सीटें बुक हो चुकी हैं।',
      pastEventMessage: 'कार्यक्रम शुरू होने के कारण बुकिंग बंद हो चुकी है।',
      notFound: 'कार्यक्रम नहीं मिला।',
    },
    bookings: {
      pageTitle: 'मेरी बुकिंग',
      pageSubtitle: 'अपनी बुक की गई टिकट और एंट्री QR पास देखें या कार्यक्रम शुरू होने से पहले रद्द करें।',
      upcomingTab: 'आगामी',
      pastTab: 'पिछली',
      cancelledTab: 'रद्द की गई',
      allTab: 'सभी',
      ticketsCount: (count) => `${count} टिकट`,
      tierLabel: 'श्रेणी',
      statusConfirmed: 'पुष्ट (Confirmed)',
      statusCancelled: 'रद्द (Cancelled)',
      cancelBooking: 'बुकिंग रद्द करें',
      cancelling: 'रद्द हो रहा है...',
      cancelSuccess: 'बुकिंग रद्द कर दी गई और सीटें वापस जोड़ दी गईं।',
      eventStartedNotice: 'कार्यक्रम शुरू हो चुका है (रद्द करना बंद)',
      viewEvent: 'कार्यक्रम देखें',
      viewEntryQr: 'एंट्री QR',
      entryQrTitle: 'डिजिटल एंट्री पास',
      entryQrSubtitle: 'त्वरित प्रवेश जांच के लिए आयोजन स्थल के प्रवेश द्वार पर यह QR पास दिखाएं।',
      entryQrPassId: 'पास आईडी',
      entryQrTier: 'टिकट श्रेणी',
      entryQrAttendee: 'दर्शक का नाम',
      entryQrTickets: 'मान्य प्रवेश',
      entryQrGateInstruction: 'गेट पर स्कैन करते समय स्क्रीन की चमक तेज रखें।',
      closeQr: 'पास बंद करें',
      emptyTitle: 'अभी कोई बुकिंग नहीं है',
      emptyBody: 'अपनी पहली टिकट बुक करने के लिए आगामी कार्यक्रम देखें।',
      browseEventsCta: 'आगामी कार्यक्रम देखें',
    },
    admin: {
      pageTitle: 'एडमिन डैशबोर्ड',
      pageSubtitle: 'कार्यक्रम बनाएं, सीटें बढ़ाएं या घटाएं, और सभी बुकिंग प्रबंधित करें।',
      createEvent: 'नया कार्यक्रम बनाएं',
      statTotalEvents: 'कुल कार्यक्रम',
      statUpcomingEvents: 'आगामी कार्यक्रम',
      statTicketsSold: 'बिके हुए टिकट',
      statRevenue: 'कुल पुष्ट आय',
      eventsTab: 'कार्यक्रम प्रबंधन',
      bookingsTab: 'सभी बुकिंग',
      searchEventsPlaceholder: 'नाम, स्थान या कोड से कार्यक्रम खोजें...',
      colEvent: 'कार्यक्रम',
      colCategory: 'श्रेणी',
      colDate: 'तिथि व समय',
      colPrice: 'मूल्य',
      colSeats: 'उपलब्ध / कुल सीटें',
      colActions: 'कार्रवाई',
      editEvent: 'जानकारी बदलें',
      adjustSeats: 'सीटें बदलें',
      deleteEvent: 'हटाएं',
      emptyEvents: 'खोज के अनुसार कोई कार्यक्रम नहीं मिला।',
      emptyBookings: 'अभी तक कोई बुकिंग नहीं हुई है।',
      colAttendee: 'उपयोगकर्ता',
      colTickets: 'टिकट',
      colTotal: 'राशि',
      colStatus: 'स्थिति',
      modalCreateTitle: 'नया कार्यक्रम बनाएं',
      modalEditTitle: 'कार्यक्रम जानकारी अपडेट करें',
      fieldCode: 'इवेंट कोड',
      fieldTitle: 'कार्यक्रम का नाम',
      fieldVenue: 'स्थान',
      fieldCategory: 'श्रेणी',
      fieldDate: 'तिथि और समय',
      fieldPriceInr: 'टिकट मूल्य (₹)',
      fieldTotalSeats: 'कुल सीटें',
      fieldDescription: 'विवरण',
      fieldImageUrl: 'इमेज URL (वैकल्पिक)',
      cancel: 'रद्द करें',
      publishEvent: 'कार्यक्रम प्रकाशित करें',
      saveChanges: 'बदलाव सहेजें',
      saving: 'सहेजा जा रहा है...',
      seatModalTitle: 'सीटें बढ़ाएं या घटाएं',
      seatModalSubtitle: (avail, total) =>
        `वर्तमान स्थिति: ${total} कुल सीटों में से ${avail} सीटें उपलब्ध हैं।`,
      increaseSeatsMode: 'सीटें बढ़ाएं',
      decreaseSeatsMode: 'सीटें घटाएं',
      seatChangeLabel: 'सीट संख्या में बदलाव',
      applySeatChange: 'सीट बदलाव लागू करें',
      deleteConfirmTitle: 'कार्यक्रम हटाएं',
      deleteConfirmBody: (title) =>
        `क्या आप वाकई "${title}" को हटाना चाहते हैं? सक्रिय बुकिंग वाले कार्यक्रम हटाए नहीं जा सकते।`,
      confirmDelete: 'हटाने की पुष्टि करें',
      eventCreatedToast: 'नया कार्यक्रम सफलतापूर्वक प्रकाशित हुआ।',
      eventUpdatedToast: 'कार्यक्रम की जानकारी अपडेट हो गई।',
      seatsUpdatedToast: 'सीट क्षमता अपडेट हो गई।',
      eventDeletedToast: 'कार्यक्रम हटा दिया गया।',
    },
    platformNumbers: {
      heading: 'आंकड़ों में हमारा मंच',
      demoNote: 'नोट: नीचे दिखाए गए आंकड़े केवल प्रदर्शन (डेमो) के लिए हैं।',
      ticketsBookedLabel: 'बुक किए गए टिकट',
      liveShowsLabel: 'आयोजित लाइव कार्यक्रम',
      partnerVenuesLabel: 'साझेदार आयोजन स्थल',
      onTimeEntryLabel: 'सुगम प्रवेश दर',
    },
    blogs: {
      heading: 'ब्लॉग और कहानियाँ',
      subtitle: 'आयोजन स्थलों की जानकारी, कलाकारों की झलक और दर्शकों के लिए उपयोगी मार्गदर्शिका।',
      readStory: 'कहानी पढ़ें',
      closeStory: 'बंद करें',
      stories: [
        {
          id: 'acoustic-sound-stages',
          category: 'संगीत कार्यक्रम',
          readTime: '4 मिनट पठन',
          title: 'ओपन-एयर एम्फीथिएटर में लाइव ध्वनि और मंच की तैयारी',
          excerpt:
            'जानिए कैसे साउंड इंजीनियर लाइव ऑर्केस्ट्रा और ओपन-एयर कॉन्सर्ट के लिए बेहतरीन ध्वनि संतुलन तैयार करते हैं।',
          body: [
            'ओपन-एयर संगीत कार्यक्रमों में दिशात्मक स्पीकर और सटीक टाइम-अलाइनमेंट का उपयोग किया जाता है ताकि हर दर्शक को स्पष्ट और संतुलित आवाज़ मिल सके।',
            'कार्यक्रम शुरू होने से पहले साउंड टीम पूरे परिसर में ध्वनि जांच करती है ताकि हवा या प्रतिध्वनि से संगीत प्रभावित न हो।',
            'बेहतर अनुभव के लिए शो से 30 मिनट पहले पहुंचें और अपनी स्टेजपास बुकिंग रसीद पर प्रवेश द्वार की जानकारी देखें।',
          ],
          imageUrl: '/src/assets/images/event_concert_live_1797013786310.jpg',
        },
        {
          id: 'engineering-summits-guide',
          category: 'सम्मेलन',
          readTime: '3 मिनट पठन',
          title: 'पूरे दिन के टेक और क्लाउड सम्मेलन का पूरा लाभ कैसे उठाएं',
          excerpt:
            'मल्टी-ट्रैक सत्रों के चयन से लेकर टीम के साथ ग्रुप टिकट बुक करने तक की व्यावहारिक रणनीति।',
          body: [
            'आधुनिक तकनीक और इंजीनियरिंग सम्मेलनों में मुख्य भाषण, व्यावहारिक कार्यशालाएं और नेटवर्किंग सत्र एक साथ चलते हैं।',
            'एक साथ कई टिकट बुक करने से आपकी टीम अलग-अलग सत्रों में भाग लेकर बाद में अनुभव साझा कर सकती है।',
            'तेज़ प्रवेश के लिए अपने इवेंट कोड और पुष्ट बुकिंग विवरण को तैयार रखें।',
          ],
          imageUrl: '/src/assets/images/event_tech_conference_1797013787825.jpg',
        },
        {
          id: 'contemporary-stage-theatre',
          category: 'नाट्य / थियेटर',
          readTime: '5 मिनट पठन',
          title: 'आधुनिक हिंदी और द्विभाषी रंगमंच की बढ़ती लोकप्रियता',
          excerpt:
            'प्रमुख सांस्कृतिक सभागारों में छोटे और सजीव नाट्य मंचन दर्शकों को फिर से थियेटर की ओर कैसे आकर्षित कर रहे हैं।',
          body: [
            'अंतरंग थियेटर मंच दर्शकों को कलाकारों के बिल्कुल करीब ले आते हैं, जिससे संवाद और प्रकाश सज्जा का प्रभाव कई गुना बढ़ जाता है।',
            'कम सीट क्षमता होने के कारण लाइव सीट संख्या देखकर समय पर बुकिंग करना बेहद मददगार रहता है।',
            'यदि आपकी योजना बदल जाए, तो कार्यक्रम शुरू होने से पहले आप कभी भी अपनी बुकिंग रद्द कर सकते हैं।',
          ],
          imageUrl: '/src/assets/images/event_theatre_stage_1797013788066.jpg',
        },
      ],
    },
    footer: {
      tagline: 'लाइव कार्यक्रम खोजें, एक से अधिक टिकट बुक करें और सीट उपलब्धता तुरंत देखें।',
      exploreHeading: 'एक्सप्लोर करें',
      supportHeading: 'सहायता और नीतियां',
      eventButton: 'कार्यक्रम',
      buyTicketButton: 'टिकट खरीदें',
      howToBuyButton: 'टिकट कैसे खरीदें',
      termsButton: 'नियम और शर्तें',
      privacyButton: 'गोपनीयता नीति',
      writeReviewButton: 'समीक्षा लिखें',
      copyright: '© 2026 स्टेजपास। सर्वाधिकार सुरक्षित।',
      closeModal: 'बंद करें',
      howToBuyTitle: 'स्टेजपास पर टिकट कैसे खरीदें',
      howToBuySteps: [
        {
          title: '01. आगामी कार्यक्रम खोजें और फ़िल्टर करें',
          detail:
            'अपनी पसंद का शो खोजने के लिए खोज बॉक्स, श्रेणी टैब, तारीख और मूल्य फ़िल्टर का उपयोग करें।',
        },
        {
          title: '02. टिकट की संख्या चुनें',
          detail:
            'कार्यक्रम खोलकर लाइव उपलब्ध सीटें देखें, 1 या अधिक टिकट चुनें और कुल राशि जांचें।',
        },
        {
          title: '03. बुकिंग की पुष्टि और प्रबंधन करें',
          detail:
            'तुरंत सीट आरक्षित करने के लिए बुक करें पर क्लिक करें। कार्यक्रम शुरू होने से पहले आप मेरी बुकिंग से रद्द भी कर सकते हैं।',
        },
      ],
      browseEventsNow: 'आगामी कार्यक्रम देखें',
      termsTitle: 'नियम और शर्तें',
      termsPoints: [
        'हर सफल बुकिंग पर लाइव उपलब्ध सीटों में से चुने गए टिकट तुरंत घट जाते हैं।',
        'उपयोगकर्ता कार्यक्रम के निर्धारित प्रारंभ समय से पहले कभी भी अपनी पुष्ट बुकिंग रद्द कर सकते हैं।',
        'कार्यक्रम शुरू होने या समाप्त होने के बाद बुकिंग रद्द करने की सुविधा बंद हो जाती है।',
        'आयोजक कार्यक्रम के स्थान, समय या सीट क्षमता में आवश्यकतानुसार बदलाव कर सकते हैं।',
      ],
      privacyTitle: 'गोपनीयता नीति',
      privacyPoints: [
        'स्टेजपास केवल लॉग इन और टिकट बुकिंग के लिए आवश्यक विवरण (नाम, ईमेल और भूमिका) सहेजता है।',
        'पासवर्ड कभी भी सादे टेक्स्ट में नहीं रखे जाते; उन्हें सर्वर पर सुरक्षित रूप से हैश किया जाता है।',
        'आपका बुकिंग इतिहास केवल आपके प्रमाणित खाते और कार्यक्रम एडमिन को दिखाई देता है।',
        'कोई भी संवेदनशील सर्वर कुंजी या क्रेडेंशियल ब्राउज़र या फ्रंटएंड कोड में संग्रहीत नहीं किया जाता है।',
      ],
      reviewTitle: 'समीक्षा लिखें',
      reviewSubtitle: 'स्टेजपास पर टिकट बुकिंग और कार्यक्रम अनुभव के बारे में अपनी राय साझा करें।',
      reviewRatingLabel: 'आपकी रेटिंग',
      reviewNameLabel: 'आपका नाम',
      reviewCommentLabel: 'आपका अनुभव / सुझाव',
      reviewCommentPlaceholder: 'बताएं कि आपको क्या अच्छा लगा या हम क्या बेहतर कर सकते हैं...',
      reviewSubmitButton: 'समीक्षा सबमिट करें',
      reviewErrorEmpty: 'कृपया सबमिट करने से पहले अपनी समीक्षा लिखें।',
      reviewSuccessToast: 'धन्यवाद! आपकी समीक्षा सफलतापूर्वक दर्ज हो गई है।',
      reviewSubmittedHeading: 'आपकी समीक्षा के लिए धन्यवाद!',
      reviewSubmittedBody: 'आपकी प्रतिक्रिया हमें सेवा को और बेहतर बनाने में मदद करती है।',
    },
    errors: {
      NAME_REQUIRED: 'पूरा नाम आवश्यक है।',
      NAME_INVALID: 'पूरा नाम 2 से 100 अक्षरों के बीच होना चाहिए।',
      EMAIL_REQUIRED: 'ईमेल पता आवश्यक है।',
      INVALID_EMAIL: 'कृपया सही ईमेल पता दर्ज करें।',
      PASSWORD_REQUIRED: 'पासवर्ड आवश्यक है।',
      WEAK_PASSWORD: 'पासवर्ड कम से कम 6 अक्षरों का हो और उसमें अक्षर व अंक शामिल हों।',
      EMAIL_IN_USE: 'इस ईमेल से पहले से एक खाता मौजूद है।',
      INVALID_CREDENTIALS: 'ईमेल या पासवर्ड गलत है।',
      UNAUTHORIZED: 'आगे बढ़ने के लिए कृपया लॉग इन करें।',
      FORBIDDEN: 'आपको यह कार्रवाई करने की अनुमति नहीं है।',
      EVENT_NOT_FOUND: 'कार्यक्रम नहीं मिला।',
      BOOKING_NOT_FOUND: 'बुकिंग नहीं मिली।',
      EVENT_CODE_INVALID: 'इवेंट कोड 2–32 बड़े अक्षरों, अंकों या हाइफ़न में होना चाहिए।',
      EVENT_CODE_EXISTS: 'इस कोड का कार्यक्रम पहले से मौजूद है।',
      TITLE_INVALID: 'कार्यक्रम का नाम 2 से 120 अक्षरों के बीच होना चाहिए।',
      VENUE_INVALID: 'स्थान 2 से 140 अक्षरों के बीच होना चाहिए।',
      CATEGORY_INVALID: 'कृपया एक मान्य श्रेणी चुनें।',
      DESCRIPTION_INVALID: 'विवरण 4 से 1000 अक्षरों के बीच होना चाहिए।',
      DATE_INVALID: 'कृपया सही तिथि और समय चुनें।',
      PRICE_INVALID: 'टिकट मूल्य 0 या अधिक रुपये में होना चाहिए।',
      SEATS_INVALID: 'कुल सीटें कम से कम 1 पूर्ण संख्या होनी चाहिए।',
      SEAT_DELTA_INVALID: 'सीट परिवर्तन 0 से अधिक पूर्ण संख्या होनी चाहिए।',
      INSUFFICIENT_SEATS_TO_REDUCE: 'पहले से बुक की गई सीटों से कम सीटें नहीं घटा सकते।',
      TICKET_COUNT_INVALID: 'कम से कम 1 पूरा टिकट चुनें।',
      TIER_INVALID: 'कृपया एक मान्य टिकट श्रेणी चुनें।',
      INSUFFICIENT_SEATS: 'चयनित टिकट उपलब्ध सीटों से अधिक हैं।',
      PAST_EVENT: 'बीते हुए कार्यक्रम के लिए टिकट बुक नहीं किए जा सकते।',
      EVENT_ALREADY_STARTED: 'कार्यक्रम शुरू होने के बाद बुकिंग रद्द नहीं की जा सकती।',
      ALREADY_CANCELLED: 'यह बुकिंग पहले ही रद्द की जा चुकी है।',
      HAS_CONFIRMED_BOOKINGS: 'जिस कार्यक्रम में पुष्ट बुकिंग हैं, उसे हटाया नहीं जा सकता।',
      IMAGE_URL_INVALID: 'इमेज URL https:// या http:// से शुरू होना चाहिए।',
      INTERNAL_ERROR: 'कुछ गड़बड़ हो गई। कृपया पुनः प्रयास करें।',
    },
  },
};
