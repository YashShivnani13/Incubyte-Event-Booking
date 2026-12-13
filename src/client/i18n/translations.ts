import type { EventCategory, TicketTier } from '../../shared/types.ts';

export type Language = 'en' | 'hi';

export interface TranslationCatalog {
  brand: string;
  languageNameEn: string;
  languageNameHi: string;
  nav: {
    events: string;
    bookings: string;
    qrScanner: string;
    adminDashboard: string;
    settings: string;
    signOut: string;
    menu: string;
    adminTag: string;
    openInMaps: string;
    mapsShort: string;
  };
  settings: {
    title: string;
    languageHeading: string;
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
    signOutButton: string;
    close: string;
  };
  categories: Record<'all' | EventCategory, string>;
  auth: {
    heroEyebrow: string;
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
    demoUserButton: string;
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
    fewSeatsLeft: string;
    soldOut: string;
    perTicket: string;
    viewAndBook: string;
    viewAndEdit: string;
    startingFrom: string;
    emptyTitle: string;
    emptyBody: string;
    loading: string;
    showGuideMore: string;
    hideGuideMore: string;
  };
  details: {
    backToEvents: string;
    venueLabel: string;
    dateLabel: string;
    timeLabel: string;
    availableSeatsLabel: string;
    eventCodeLabel: string;
    ticketPriceLabel: string;
    durationLabel: string;
    languageLabel: string;
    entryLabel: string;
    categoryMeta: Record<
      EventCategory,
      {
        duration: string;
        language: string;
        entry: string;
      }
    >;
    selectTier: string;
    tiers: Record<
      'silver' | 'gold' | 'vip',
      {
        name: string;
        multiplierLabel: string;
      }
    >;
    tierPerksByCategory: Record<EventCategory, Record<'silver' | 'gold' | 'vip', string>>;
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
    adminPanelTitle: string;
    adminCannotBookNote: string;
    editThisEvent: string;
    adjustEventSeats: string;
    eventSummaryBookedSeats: string;
    eventSummaryRevenue: string;
    attendeesHeading: string;
    attendeesFilterAll: string;
    attendeesFilterConfirmed: string;
    attendeesFilterCancelled: string;
    attendeesEmpty: string;
    colAttendee: string;
    colTier: string;
    colSeats: string;
    colAmount: string;
    colStatus: string;
    checkedInLabel: string;
    notCheckedInLabel: string;
    startTimingLabel: string;
    startsAtLabel: string;
    takingStageHeading: string;
    aboutVenueHeading: string;
    thingsToKnowHeading: string;
    moreInfoHeading: string;
    termsTab: string;
    faqsTab: string;
    ticketBooked: {
      heading: string;
      subtitle: string;
      confirmedStamp: string;
      passHolderLabel: string;
      totalPaidLabel: string;
      stubTitle: string;
      tearHint: string;
      tearResetHint: string;
      replayAnimation: string;
      viewMyBookings: string;
      browseMoreEvents: string;
    };
  };
  bookings: {
    pageTitle: string;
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
    viewEventDetails: string;
    editEvent: string;
    adjustSeats: string;
    deleteEvent: string;
    emptyEvents: string;
    emptyBookings: string;
    colAttendee: string;
    colTier: string;
    colTickets: string;
    colTotal: string;
    colStatus: string;
    colBookedSeats: string;
    filterByEvent: string;
    loadMoreEvents: string;
    loadMoreBookings: string;
    modalCreateTitle: string;
    modalEditTitle: string;
    fieldCode: string;
    fieldTitle: string;
    fieldVenue: string;
    fieldGoogleMapsUrl: string;
    fieldGoogleMapsPlaceholder: string;
    fieldCategory: string;
    fieldDate: string;
    fieldPriceInr: string;
    fieldTotalSeats: string;
    fieldDescription: string;
    fieldStageLineup: string;
    fieldStageLineupPlaceholder: string;
    fieldVenueAbout: string;
    fieldVenueAboutPlaceholder: string;
    fieldImageUrl: string;
    tiersSectionHeading: string;
    tiersSectionHint: string;
    addTierButton: string;
    removeTierButton: string;
    tierNamePlaceholder: string;
    tierPriceLabel: string;
    tierDescPlaceholder: string;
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
    scanner: {
      pageTitle: string;
      pageSubtitle: string;
      startCamera: string;
      stopCamera: string;
      uploadQrImage: string;
      manualPlaceholder: string;
      verifyButton: string;
      verifying: string;
      autoCheckInLabel: string;
      checkInButton: string;
      checkingIn: string;
      cameraUnavailable: string;
      cameraPermissionDenied: string;
      cameraNotFound: string;
      cameraInUse: string;
      cameraUnsupported: string;
      startingCamera: string;
      qrNotDetectedInImage: string;
      recentScansHeading: string;
      recentScansEmpty: string;
      statusValid: string;
      statusCheckedIn: string;
      statusAlreadyCheckedIn: string;
      statusCancelled: string;
      statusInvalid: string;
    };
  };
  platformNumbers: {
    heading: string;
    demoNote: string;
    ticketsBookedLabel: string;
    liveShowsLabel: string;
    partnerVenuesLabel: string;
    citiesCoveredLabel: string;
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
      author: string;
      publishedDate: string;
      title: string;
      excerpt: string;
      body: string[];
      imageUrl?: string;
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
    recentReviewsHeading: string;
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
      qrScanner: 'QR Scanner',
      adminDashboard: 'Admin Dashboard',
      settings: 'Settings',
      signOut: 'Sign Out',
      menu: 'Menu',
      adminTag: 'Admin',
      openInMaps: 'Open in Google Maps',
      mapsShort: 'Google Maps',
    },
    settings: {
      title: 'Account Settings',
      languageHeading: 'Preferred Language',
      profileHeading: 'Profile Information',
      displayNameLabel: 'Full Name',
      emailLabel: 'Email Address',
      emailLockedHint: 'Account email cannot be changed.',
      roleLabel: 'Account',
      roleAdmin: 'Admin',
      roleUser: 'Member',
      saveProfile: 'Save Profile',
      savingProfile: 'Saving...',
      profileSavedToast: 'Profile updated.',
      sessionHeading: 'Session',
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
      heroEyebrow: 'Account mode',
      signInTab: 'Sign In',
      createAccountTab: 'Create Account',
      signInHeading: 'Welcome Back',
      signInSubheading: 'Sign in to view your bookings and book tickets.',
      registerHeading: 'Create Account',
      registerSubheading: 'Enter your details to create a Stagepass account.',
      fullNameLabel: 'Full Name',
      fullNamePlaceholder: 'Rohan Kulkarni',
      emailLabel: 'Email Address',
      emailPlaceholder: 'rohan.kulkarni@gmail.com',
      passwordLabel: 'Password',
      passwordPlaceholder: 'Enter password',
      showPassword: 'Show password',
      hidePassword: 'Hide password',
      signInButton: 'Sign In',
      signingIn: 'Signing in...',
      createAccountButton: 'Create Account',
      creatingAccount: 'Creating account...',
      curtainSignupTitle: 'New to Stagepass?',
      curtainSignupCopy:
        'Create an account to book tickets and keep all your entry passes in one place.',
      curtainSignupButton: 'Sign Up',
      curtainSigninTitle: 'Already have an account?',
      curtainSigninCopy: 'Sign in to view your upcoming shows and saved entry passes.',
      curtainSigninButton: 'Sign In',
      needAccountPrompt: 'Need an account?',
      createOneLink: 'Create one',
      alreadyRegisteredPrompt: 'Already registered?',
      signInLink: 'Sign in',
      passwordRuleLength: 'At least 6 characters',
      passwordRuleMix: 'Includes letters & numbers',
      demoUserButton: 'Continue as Demo User',
    },
    events: {
      pageTitle: 'Upcoming Events',
      pageSubtitle: 'Concerts, conferences, sports, and theatre across Indian cities.',
      searchPlaceholder: 'Search by event title, venue, or code...',
      dateFromLabel: 'From Date',
      dateToLabel: 'To Date',
      minPriceLabel: 'Min Price (₹)',
      maxPriceLabel: 'Max Price (₹)',
      resetFilters: 'Reset Filters',
      filtersToggle: 'Filters',
      seatsLeft: 'seats left',
      fewSeatsLeft: 'Few seats left',
      soldOut: 'Sold Out',
      perTicket: 'per ticket',
      viewAndBook: 'View & Book',
      viewAndEdit: 'View & Edit',
      startingFrom: 'From',
      emptyTitle: 'No matching upcoming events',
      emptyBody: 'Try adjusting your search keywords, category, date range, or price filter.',
      loading: 'Loading upcoming events...',
      showGuideMore: 'Things to Know & More (T&C, FAQs)',
      hideGuideMore: 'Hide Event Guide',
    },
    details: {
      backToEvents: 'Back to Events',
      venueLabel: 'Venue',
      dateLabel: 'Date',
      timeLabel: 'Time',
      availableSeatsLabel: 'Available Seats',
      eventCodeLabel: 'Event Code',
      ticketPriceLabel: 'Ticket Price',
      durationLabel: 'Duration',
      languageLabel: 'Language',
      entryLabel: 'Entry',
      categoryMeta: {
        concert: {
          duration: 'Approx. 2 hrs',
          language: 'Hindi / Instrumental',
          entry: 'Gates open 45 min before start',
        },
        conference: {
          duration: 'Full day (9:30 AM – 5:30 PM)',
          language: 'English',
          entry: 'Registration desk opens 8:45 AM',
        },
        sports: {
          duration: '90 min + halftime',
          language: 'Stadium event',
          entry: 'Gates open 90 min before kick-off',
        },
        theatre: {
          duration: '1 hr 40 min (no interval)',
          language: 'Hindi & English',
          entry: 'Doors close at curtain rise',
        },
      },
      selectTier: 'Select Ticket Tier',
      tiers: {
        silver: {
          name: 'Silver Standard',
          multiplierLabel: 'Base Price',
        },
        gold: {
          name: 'Gold Prime',
          multiplierLabel: '1.5x',
        },
        vip: {
          name: 'VIP Lounge',
          multiplierLabel: '2.2x',
        },
      },
      tierPerksByCategory: {
        concert: {
          silver: 'Lawn & rear gallery access with QR entry',
          gold: 'Mid-tier seated block near sound desk',
          vip: 'Front enclosure closest to stage & priority gate',
        },
        conference: {
          silver: 'Main auditorium seating & afternoon tea',
          gold: 'Reserved front half rows & lunch pass',
          vip: 'Front rows, speaker lounge access & badge desk',
        },
        sports: {
          silver: 'Upper East & West gallery seating',
          gold: 'Lower stand midfield view with shade cover',
          vip: 'Club pavilion seating & hospitality deck access',
        },
        theatre: {
          silver: 'Rear tiered seating with clear sightline',
          gold: 'Center rows 4–7 facing main thrust stage',
          vip: 'Front rows 1–3 closest to performers',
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
      billConvenienceFee: 'Booking Fee',
      billFreeLabel: '₹0',
      totalLabel: 'Total Payable',
      bookButton: (count) => `Book ${count} ${count === 1 ? 'Ticket' : 'Tickets'}`,
      bookingInProgress: 'Confirming booking...',
      bookingSuccess: 'Tickets confirmed! Your digital pass is ready.',
      soldOutMessage: 'All seats for this event have been booked.',
      pastEventMessage: 'Booking is closed because this event has already started.',
      notFound: 'Event could not be found.',
      adminPanelTitle: 'Admin Event Controls',
      adminCannotBookNote:
        'Administrators can edit this event and review attendee bookings here. Ticket booking is available to attendee accounts only.',
      editThisEvent: 'Edit Event',
      adjustEventSeats: 'Adjust Seats',
      eventSummaryBookedSeats: 'Booked Seats',
      eventSummaryRevenue: 'Confirmed Revenue',
      attendeesHeading: 'Booked Attendees & Seats',
      attendeesFilterAll: 'All',
      attendeesFilterConfirmed: 'Confirmed',
      attendeesFilterCancelled: 'Cancelled',
      attendeesEmpty: 'No bookings have been placed for this event yet.',
      colAttendee: 'Attendee',
      colTier: 'Tier',
      colSeats: 'Seats',
      colAmount: 'Amount',
      colStatus: 'Status',
      checkedInLabel: 'Checked In',
      notCheckedInLabel: 'Pending Entry',
      startTimingLabel: 'Start Timing',
      startsAtLabel: 'Starts',
      takingStageHeading: "Who's Taking the Stage",
      aboutVenueHeading: 'About the Venue',
      thingsToKnowHeading: 'Things to Know',
      moreInfoHeading: 'More',
      termsTab: 'Terms & Conditions',
      faqsTab: 'FAQs',
      ticketBooked: {
        heading: 'Ticket Confirmed!',
        subtitle: 'Your digital pass is printed and saved in My Bookings.',
        confirmedStamp: 'Confirmed Pass',
        passHolderLabel: 'Pass Holder',
        totalPaidLabel: 'Total Paid',
        stubTitle: 'Admit Gate Stub',
        tearHint: 'Tap stub to preview tear',
        tearResetHint: 'Stub detached · Tap to reset',
        replayAnimation: 'Replay Animation',
        viewMyBookings: 'View My Bookings',
        browseMoreEvents: 'Browse More Events',
      },
    },
    bookings: {
      pageTitle: 'My Bookings',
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
      entryQrSubtitle: 'Show this QR code at the venue gate.',
      entryQrPassId: 'Pass ID',
      entryQrTier: 'Ticket Tier',
      entryQrAttendee: 'Attendee',
      entryQrTickets: 'Admits',
      entryQrGateInstruction: 'Keep screen brightness up at the gate scanner.',
      closeQr: 'Close Pass',
      emptyTitle: 'No bookings found',
      emptyBody: 'Explore upcoming events to book your first tickets.',
      browseEventsCta: 'Browse Upcoming Events',
    },
    admin: {
      pageTitle: 'Admin Dashboard',
      pageSubtitle: 'Events, seat capacity, and attendee bookings.',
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
      viewEventDetails: 'View Details',
      editEvent: 'Edit Event',
      adjustSeats: 'Adjust Seats',
      deleteEvent: 'Delete Event',
      emptyEvents: 'No events match your search.',
      emptyBookings: 'No bookings have been placed yet.',
      colAttendee: 'Attendee',
      colTier: 'Tier',
      colTickets: 'Tickets',
      colTotal: 'Amount',
      colStatus: 'Status',
      colBookedSeats: 'Booked',
      filterByEvent: 'All Events',
      loadMoreEvents: 'Load More Events',
      loadMoreBookings: 'Load More Bookings',
      modalCreateTitle: 'Create Event',
      modalEditTitle: 'Update Event Information',
      fieldCode: 'Event Code',
      fieldTitle: 'Event Title',
      fieldVenue: 'Venue',
      fieldGoogleMapsUrl: 'Google Maps Location Link (optional)',
      fieldGoogleMapsPlaceholder: 'https://maps.google.com/?q=...',
      fieldCategory: 'Category',
      fieldDate: 'Date & Time',
      fieldPriceInr: 'Base Ticket Price (₹)',
      fieldTotalSeats: 'Total Seats',
      fieldDescription: 'Description',
      fieldStageLineup: "Who's Taking the Stage (optional)",
      fieldStageLineupPlaceholder: 'Headliners, speakers, teams, or featured performers...',
      fieldVenueAbout: 'Location & Seating Notes (optional)',
      fieldVenueAboutPlaceholder: 'Seating layout, metro/parking access, and venue highlights...',
      fieldImageUrl: 'Image URL (optional)',
      tiersSectionHeading: 'Ticket Tiers & Prices',
      tiersSectionHint: 'Define ticket categories and INR prices for attendees.',
      addTierButton: 'Add Tier',
      removeTierButton: 'Remove tier',
      tierNamePlaceholder: 'Tier name (e.g. VIP Lounge)',
      tierPriceLabel: 'Price (₹)',
      tierDescPlaceholder: 'Perks or seating note (optional)',
      cancel: 'Cancel',
      publishEvent: 'Publish Event',
      saveChanges: 'Save Changes',
      saving: 'Saving...',
      seatModalTitle: 'Increase or Decrease Seats',
      seatModalSubtitle: (avail, total) =>
        `Current capacity: ${avail} available out of ${total} total seats.`,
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
      scanner: {
        pageTitle: 'Gate QR Scanner',
        pageSubtitle:
          'Scan attendee entry passes with your camera, upload a QR image, or enter a Pass ID.',
        startCamera: 'Start Camera',
        stopCamera: 'Stop Camera',
        uploadQrImage: 'Upload QR Image',
        manualPlaceholder: 'Paste QR payload (STAGEPASS|...) or Pass ID (PASS-...)',
        verifyButton: 'Verify Pass',
        verifying: 'Verifying...',
        autoCheckInLabel: 'Auto check-in on valid scan',
        checkInButton: 'Admit & Check In',
        checkingIn: 'Checking in...',
        cameraUnavailable:
          'Camera permission was denied or no camera was detected. Use QR image upload or manual Pass ID entry.',
        cameraPermissionDenied:
          'Camera access was blocked or denied. Allow camera access in your browser site settings, or use QR image upload or manual Pass ID entry.',
        cameraNotFound:
          'No camera was detected on this device. Use QR image upload or manual Pass ID entry.',
        cameraInUse:
          'Your camera is currently in use by another app or browser tab. Close it and try again.',
        cameraUnsupported:
          'Live camera scanning requires HTTPS and browser camera support. Use QR image upload or manual Pass ID entry.',
        startingCamera: 'Starting Camera...',
        qrNotDetectedInImage: 'No QR code was detected in the selected image.',
        recentScansHeading: 'Recent Gate Scans',
        recentScansEmpty: 'Verified and checked-in passes will appear here.',
        statusValid: 'Valid Pass',
        statusCheckedIn: 'Checked In',
        statusAlreadyCheckedIn: 'Already Checked In',
        statusCancelled: 'Cancelled Pass',
        statusInvalid: 'Invalid Pass',
      },
    },
    platformNumbers: {
      heading: 'Our Platform in Numbers',
      demoNote: 'Sample demo figures shown for illustration.',
      ticketsBookedLabel: 'Tickets Booked',
      liveShowsLabel: 'Live Shows Hosted',
      partnerVenuesLabel: 'Partner Venues',
      citiesCoveredLabel: 'Cities Covered',
    },
    blogs: {
      heading: 'Blogs & Stories',
      subtitle: 'Notes from venue crews, sound engineers, and regular eventgoers.',
      readStory: 'Read Story',
      closeStory: 'Close',
      stories: [
        {
          id: 'open-air-soundcheck-notes',
          category: 'Concerts',
          readTime: '3 min read',
          author: 'Meera Deshmukh',
          publishedDate: '14 Nov 2026',
          title: 'Why Standing Near the Sound Desk Beats the Front Barricade',
          excerpt:
            'A concert engineer explains how outdoor delay towers are tuned at dusk and where vocal clarity actually peaks.',
          body: [
            'At open-air grounds like Jio World Garden, the front barricade puts you right below the stage monitors—meaning bass cabinets dominate while vocals carry overhead. Walk 25 to 30 meters back near the front-of-house console and you hear the exact mix the sound engineer is balancing.',
            'Crew teams walk the lawn rows during the 5:30 PM soundcheck to compensate for evening coastal wind. Arriving 30 minutes before gates close gives you enough time to settle in that central listening pocket before the opening set.',
          ],
          imageUrl: '/src/assets/images/blog_soundcheck_console_1797074064666.jpg',
        },
        {
          id: 'conference-track-notes',
          category: 'Conferences',
          readTime: '4 min read',
          author: 'Karthik Nair',
          publishedDate: '28 Nov 2026',
          title: 'Planning a Single-Day Tech Summit Without Session Fatigue',
          excerpt:
            'Notes from regular Bengaluru conference attendees on picking two deep tracks and leaving room for hallway talks.',
          body: [
            'Trying to sit through eight consecutive talks between 10 AM and 5 PM rarely works. Most engineers get far more value by marking two deep-dive sessions in the morning and keeping one afternoon slot open for Q&A corners.',
            'If your team is attending together, split parallel tracks in the afternoon and compare notes over evening coffee rather than crowding into the same hall.',
            'At KTPO Whitefield, morning traffic along ITPL Road builds up quickly after 9:15 AM—reach the registration desk half an hour early so badge pickup never cuts into the opening keynote.',
            'Bring a light jacket as well: conference auditoriums stay heavily air-conditioned even during afternoon sessions.',
          ],
        },
        {
          id: 'juhu-evening-curtain-rise',
          category: 'Theatre',
          readTime: '4 min read',
          author: 'Farhan Qureshi',
          publishedDate: '4 Dec 2026',
          title: 'Evenings at Prithvi: Tea in the Courtyard Before Curtain Rise',
          excerpt:
            'In Juhu, half the ritual of watching a two-act play happens outside the brick auditorium before the first bell rings.',
          body: [
            'Prithvi Theatre runs strictly on time. Because the thrust stage places the audience just a few feet from the actors, ushers close the doors the moment the third bell fades and do not permit late entry.',
            'Regulars arrive an hour early—grabbing Irani chai and bun maska under the bamboo canopy in the courtyard while actors and crew cross paths near the foyer bookshop.',
            'With fewer than a hundred seats inside the hall, every corner has a direct view, though rows two and three give you the sharpest sense of stage lighting and unamplified dialogue.',
          ],
          imageUrl: '/src/assets/images/blog_theatre_courtyard_1797074065449.jpg',
        },
      ],
    },
    footer: {
      tagline: 'Live concerts, sports, conferences, and theatre across India.',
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
            'Search by title, venue, category, date, or INR price range on Upcoming Events.',
        },
        {
          title: '02. Pick Your Tier & Quantity',
          detail:
            'Open an event to select Silver, Gold, or VIP seating, set ticket count, and check the itemized INR total.',
        },
        {
          title: '03. Get Your Entry QR Pass',
          detail:
            'Confirmed bookings appear immediately in My Bookings with a scannable Entry QR code and pre-show cancellation.',
        },
      ],
      browseEventsNow: 'Browse Upcoming Events',
      termsTitle: 'Terms & Conditions',
      termsPoints: [
        'Seats are deducted from event availability immediately upon booking confirmation.',
        'Confirmed tickets can be cancelled anytime before the scheduled event start time.',
        'Cancellations close once an event starts, and past-event tickets are non-refundable.',
        'Organizers may update event schedule, venue entry instructions, or total capacity.',
      ],
      privacyTitle: 'Privacy Policy',
      privacyPoints: [
        'We collect your name, email address, and booking records solely to issue tickets and verify venue entry.',
        'Your booking details are used only for order confirmation, Entry QR passes, and customer support.',
        'Stagepass does not sell or rent attendee contact details to third-party advertisers.',
        'To request account closure or removal of past booking records, contact support@stagepass.in.',
      ],
      reviewTitle: 'Write a Review',
      reviewSubtitle: 'Share your experience booking events and tickets on Stagepass.',
      reviewRatingLabel: 'Your Rating',
      reviewNameLabel: 'Your Name',
      reviewCommentLabel: 'Review Feedback',
      reviewCommentPlaceholder: 'Tell us what worked well or what we can improve...',
      reviewSubmitButton: 'Submit Review',
      reviewErrorEmpty: 'Please write a short review before submitting.',
      reviewSuccessToast: 'Thank you! Your review has been saved.',
      reviewSubmittedHeading: 'Thank you for your review!',
      reviewSubmittedBody: 'Your review has been saved below.',
      recentReviewsHeading: 'Your Recent Reviews',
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
      MAPS_URL_INVALID: 'Google Maps link must be a valid https:// or http:// URL.',
      TIERS_INVALID: 'Please define between 1 and 6 ticket tiers.',
      TIER_NAME_INVALID: 'Each ticket tier name must be between 2 and 60 characters.',
      ADMIN_CANNOT_BOOK: 'Administrators cannot book tickets.',
      AUTH_PROVIDER_DISABLED:
        'Email/Password sign-in is disabled in your authentication console settings. Enable Email/Password sign-in and try again.',
      AUTH_PROVIDER_CONFIG_ERROR:
        'Authentication is not configured for this project. Enable Email/Password sign-in in your authentication console and redeploy.',
      FIRESTORE_PERMISSION_DENIED:
        'Database permission denied. Deploy the updated database security rules and try again.',
      API_UNAVAILABLE:
        'Unable to reach the backend API server. Ensure the Node/Express server is deployed and running.',
      USER_DISABLED: 'This account has been disabled.',
      TOO_MANY_ATTEMPTS: 'Too many failed sign-in attempts. Please wait a moment and try again.',
      AUTH_SERVICE_UNREACHABLE: 'Unable to reach the authentication service. Please try again.',
      AUTH_PROVIDER_ERROR: 'Authentication request failed. Please try again.',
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
      qrScanner: 'QR स्कैनर',
      adminDashboard: 'एडमिन डैशबोर्ड',
      settings: 'सेटिंग्स',
      signOut: 'लॉग आउट',
      menu: 'मेनू',
      adminTag: 'एडमिन',
      openInMaps: 'Google Maps में खोलें',
      mapsShort: 'Google Maps',
    },
    settings: {
      title: 'खाता सेटिंग्स',
      languageHeading: 'भाषा चुनें',
      profileHeading: 'प्रोफ़ाइल जानकारी',
      displayNameLabel: 'पूरा नाम',
      emailLabel: 'ईमेल पता',
      emailLockedHint: 'खाते का ईमेल पता बदला नहीं जा सकता।',
      roleLabel: 'खाता',
      roleAdmin: 'एडमिन',
      roleUser: 'सदस्य',
      saveProfile: 'प्रोफ़ाइल सहेजें',
      savingProfile: 'सहेजा जा रहा है...',
      profileSavedToast: 'प्रोफ़ाइल अपडेट हो गई।',
      sessionHeading: 'सत्र',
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
      heroEyebrow: 'खाता विकल्प',
      signInTab: 'लॉग इन',
      createAccountTab: 'नया खाता',
      signInHeading: 'वापसी पर स्वागत है',
      signInSubheading: 'अपनी बुकिंग देखने और टिकट बुक करने के लिए लॉग इन करें।',
      registerHeading: 'नया खाता बनाएं',
      registerSubheading: 'अपना स्टेजपास खाता बनाने के लिए जानकारी भरें।',
      fullNameLabel: 'पूरा नाम',
      fullNamePlaceholder: 'रोहन कुलकर्णी',
      emailLabel: 'ईमेल पता',
      emailPlaceholder: 'rohan.kulkarni@gmail.com',
      passwordLabel: 'पासवर्ड',
      passwordPlaceholder: 'पासवर्ड दर्ज करें',
      showPassword: 'पासवर्ड दिखाएं',
      hidePassword: 'पासवर्ड छिपाएं',
      signInButton: 'लॉग इन करें',
      signingIn: 'लॉग इन हो रहा है...',
      createAccountButton: 'खाता बनाएं',
      creatingAccount: 'खाता बन रहा है...',
      curtainSignupTitle: 'स्टेजपास पर नए हैं?',
      curtainSignupCopy:
        'टिकट बुक करने और अपने सभी एंट्री पास एक जगह रखने के लिए नया खाता बनाएं।',
      curtainSignupButton: 'नया खाता बनाएं',
      curtainSigninTitle: 'पहले से खाता है?',
      curtainSigninCopy: 'अपने आगामी शो और एंट्री पास देखने के लिए लॉग इन करें।',
      curtainSigninButton: 'लॉग इन',
      needAccountPrompt: 'नया खाता चाहिए?',
      createOneLink: 'अभी बनाएं',
      alreadyRegisteredPrompt: 'पहले से खाता है?',
      signInLink: 'लॉग इन करें',
      passwordRuleLength: 'कम से कम 6 अक्षर',
      passwordRuleMix: 'अक्षर और अंक दोनों शामिल हों',
      demoUserButton: 'डेमो उपयोगकर्ता के रूप में लॉग इन करें',
    },
    events: {
      pageTitle: 'आगामी कार्यक्रम',
      pageSubtitle: 'भारत के प्रमुख शहरों में संगीत, सम्मेलन, खेल और नाट्य कार्यक्रम।',
      searchPlaceholder: 'कार्यक्रम का नाम, स्थान या कोड खोजें...',
      dateFromLabel: 'प्रारंभ तिथि',
      dateToLabel: 'अंतिम तिथि',
      minPriceLabel: 'न्यूनतम मूल्य (₹)',
      maxPriceLabel: 'अधिकतम मूल्य (₹)',
      resetFilters: 'फ़िल्टर रीसेट करें',
      filtersToggle: 'फ़िल्टर',
      seatsLeft: 'सीटें शेष',
      fewSeatsLeft: 'कुछ ही सीटें शेष',
      soldOut: 'हाउसफुल',
      perTicket: 'प्रति टिकट',
      viewAndBook: 'विवरण और बुकिंग',
      viewAndEdit: 'देखें और संपादित करें',
      startingFrom: 'शुरुआती',
      emptyTitle: 'कोई मिलता-जुलता कार्यक्रम नहीं मिला',
      emptyBody: 'खोज शब्द, श्रेणी, तारीख या मूल्य फ़िल्टर बदलकर पुनः प्रयास करें।',
      loading: 'आगामी कार्यक्रम लोड हो रहे हैं...',
      showGuideMore: 'जानने योग्य बातें व अधिक (नियम, FAQ)',
      hideGuideMore: 'विवरण छिपाएं',
    },
    details: {
      backToEvents: 'कार्यक्रमों पर वापस जाएं',
      venueLabel: 'स्थान',
      dateLabel: 'तारीख',
      timeLabel: 'समय',
      availableSeatsLabel: 'उपलब्ध सीटें',
      eventCodeLabel: 'इवेंट कोड',
      ticketPriceLabel: 'टिकट मूल्य',
      durationLabel: 'अवधि',
      languageLabel: 'भाषा',
      entryLabel: 'प्रवेश',
      categoryMeta: {
        concert: {
          duration: 'लगभग 2 घंटे',
          language: 'हिन्दी / वाद्य संगीत',
          entry: 'शो से 45 मिनट पहले प्रवेश शुरू',
        },
        conference: {
          duration: 'पूरा दिन (सुबह 9:30 – शाम 5:30)',
          language: 'अंग्रेज़ी',
          entry: 'रजिस्ट्रेशन डेस्क सुबह 8:45 से खुलेगा',
        },
        sports: {
          duration: '90 मिनट + हाफ़टाइम',
          language: 'स्टेडियम मैच',
          entry: 'मैच से 90 मिनट पहले गेट खुलेंगे',
        },
        theatre: {
          duration: '1 घंटा 40 मिनट (बिना अंतराल)',
          language: 'हिन्दी और अंग्रेज़ी',
          entry: 'पर्दा उठते ही दरवाज़े बंद हो जाएंगे',
        },
      },
      selectTier: 'टिकट श्रेणी चुनें',
      tiers: {
        silver: {
          name: 'सिल्वर स्टैंडर्ड',
          multiplierLabel: 'आधार मूल्य',
        },
        gold: {
          name: 'गोल्ड प्राइम',
          multiplierLabel: '1.5x',
        },
        vip: {
          name: 'VIP लाउंज',
          multiplierLabel: '2.2x',
        },
      },
      tierPerksByCategory: {
        concert: {
          silver: 'लॉन और पिछली गैलरी में सामान्य प्रवेश',
          gold: 'साउंड डेस्क के पास मध्य क्षेत्र की आरक्षित सीट',
          vip: 'मंच के सबसे करीब फ्रंट ज़ोन और तेज़ गेट प्रवेश',
        },
        conference: {
          silver: 'मुख्य सभागार में सीट और शाम की चाय',
          gold: 'आगे की कतारों में आरक्षित सीट और लंच पास',
          vip: 'फ्रंट रो सीट, स्पीकर लाउंज और अलग बैज डेस्क',
        },
        sports: {
          silver: 'ईस्ट और वेस्ट ऊपरी गैलरी सीट',
          gold: 'मिडफील्ड के सामने शेड वाले लोअर स्टैंड की सीट',
          vip: 'क्लब पवेलियन सीट और हॉस्पिटैलिटी डेस्क',
        },
        theatre: {
          silver: 'पीछे की सीढ़ीदार कतारों से साफ़ दृश्य',
          gold: 'थ्रस्ट मंच के सामने बीच की 4–7 कतारें',
          vip: 'कलाकारों के सबसे नज़दीक पहली 1–3 कतारें',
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
      billConvenienceFee: 'बुकिंग शुल्क',
      billFreeLabel: '₹0',
      totalLabel: 'कुल देय राशि',
      bookButton: (count) => `${count} टिकट बुक करें`,
      bookingInProgress: 'बुकिंग की पुष्टि हो रही है...',
      bookingSuccess: 'टिकट पक्के हो गए! आपका डिजिटल पास तैयार है।',
      soldOutMessage: 'इस कार्यक्रम की सभी सीटें बुक हो चुकी हैं।',
      pastEventMessage: 'कार्यक्रम शुरू होने के कारण बुकिंग बंद हो चुकी है।',
      notFound: 'कार्यक्रम नहीं मिला।',
      adminPanelTitle: 'एडमिन कार्यक्रम नियंत्रण',
      adminCannotBookNote:
        'एडमिन यहाँ कार्यक्रम की जानकारी संपादित कर सकते हैं और बुकिंग सूची देख सकते हैं। टिकट बुकिंग केवल दर्शक खातों के लिए है।',
      editThisEvent: 'कार्यक्रम संपादित करें',
      adjustEventSeats: 'सीटें बदलें',
      eventSummaryBookedSeats: 'बुक सीटें',
      eventSummaryRevenue: 'कुल पुष्ट आय',
      attendeesHeading: 'बुकिंग करने वाले दर्शक और सीटें',
      attendeesFilterAll: 'सभी',
      attendeesFilterConfirmed: 'पुष्ट',
      attendeesFilterCancelled: 'रद्द',
      attendeesEmpty: 'इस कार्यक्रम के लिए अभी तक कोई बुकिंग नहीं हुई है।',
      colAttendee: 'दर्शक',
      colTier: 'श्रेणी',
      colSeats: 'सीटें',
      colAmount: 'राशि',
      colStatus: 'स्थिति',
      checkedInLabel: 'चेक-इन पूर्ण',
      notCheckedInLabel: 'प्रवेश शेष',
      startTimingLabel: 'शुरू होने का समय',
      startsAtLabel: 'प्रारंभ',
      takingStageHeading: 'मंच पर कलाकार / वक्ता',
      aboutVenueHeading: 'आयोजन स्थल के बारे में',
      thingsToKnowHeading: 'जानने योग्य बातें',
      moreInfoHeading: 'अधिक जानकारी',
      termsTab: 'नियम और शर्तें',
      faqsTab: 'अक्सर पूछे जाने वाले प्रश्न (FAQs)',
      ticketBooked: {
        heading: 'टिकट बुक हो गए!',
        subtitle: 'आपका डिजिटल प्रवेश पास जारी हो चुका है और मेरी बुकिंग में सुरक्षित है।',
        confirmedStamp: 'पुष्ट पास',
        passHolderLabel: 'पास धारक',
        totalPaidLabel: 'कुल भुगतान',
        stubTitle: 'प्रवेश द्वार स्टब',
        tearHint: 'टिकट स्टब झलक के लिए टैप करें',
        tearResetHint: 'स्टब अलग हुआ · रीसेट करने के लिए टैप करें',
        replayAnimation: 'एनीमेशन फिर से देखें',
        viewMyBookings: 'मेरी बुकिंग देखें',
        browseMoreEvents: 'अन्य कार्यक्रम देखें',
      },
    },
    bookings: {
      pageTitle: 'मेरी बुकिंग',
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
      entryQrSubtitle: 'प्रवेश द्वार पर यह QR कोड दिखाएं।',
      entryQrPassId: 'पास आईडी',
      entryQrTier: 'टिकट श्रेणी',
      entryQrAttendee: 'दर्शक का नाम',
      entryQrTickets: 'मान्य प्रवेश',
      entryQrGateInstruction: 'गेट पर स्कैन करते समय स्क्रीन की रोशनी तेज़ रखें।',
      closeQr: 'पास बंद करें',
      emptyTitle: 'अभी कोई बुकिंग नहीं है',
      emptyBody: 'अपनी पहली टिकट बुक करने के लिए आगामी कार्यक्रम देखें।',
      browseEventsCta: 'आगामी कार्यक्रम देखें',
    },
    admin: {
      pageTitle: 'एडमिन डैशबोर्ड',
      pageSubtitle: 'कार्यक्रम, सीट क्षमता और बुकिंग प्रबंधन।',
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
      viewEventDetails: 'विवरण देखें',
      editEvent: 'जानकारी बदलें',
      adjustSeats: 'सीटें बदलें',
      deleteEvent: 'हटाएं',
      emptyEvents: 'खोज के अनुसार कोई कार्यक्रम नहीं मिला।',
      emptyBookings: 'अभी तक कोई बुकिंग नहीं हुई है।',
      colAttendee: 'उपयोगकर्ता',
      colTier: 'श्रेणी',
      colTickets: 'टिकट',
      colTotal: 'राशि',
      colStatus: 'स्थिति',
      colBookedSeats: 'बुक सीटें',
      filterByEvent: 'सभी कार्यक्रम',
      loadMoreEvents: 'और कार्यक्रम लोड करें',
      loadMoreBookings: 'और बुकिंग लोड करें',
      modalCreateTitle: 'नया कार्यक्रम बनाएं',
      modalEditTitle: 'कार्यक्रम जानकारी अपडेट करें',
      fieldCode: 'इवेंट कोड',
      fieldTitle: 'कार्यक्रम का नाम',
      fieldVenue: 'स्थान',
      fieldGoogleMapsUrl: 'Google Maps लोकेशन लिंक (वैकल्पिक)',
      fieldGoogleMapsPlaceholder: 'https://maps.google.com/?q=...',
      fieldCategory: 'श्रेणी',
      fieldDate: 'तिथि और समय',
      fieldPriceInr: 'आधार टिकट मूल्य (₹)',
      fieldTotalSeats: 'कुल सीटें',
      fieldDescription: 'विवरण',
      fieldStageLineup: 'मंच पर कलाकार / वक्ता (वैकल्पिक)',
      fieldStageLineupPlaceholder: 'मुख्य कलाकार, वक्ता, टीमें या विशेष अतिथि...',
      fieldVenueAbout: 'स्थल और बैठने का विवरण (वैकल्पिक)',
      fieldVenueAboutPlaceholder: 'बैठने की व्यवस्था, मेट्रो/पार्किंग और स्थल की मुख्य सुविधाएं...',
      fieldImageUrl: 'इमेज URL (वैकल्पिक)',
      tiersSectionHeading: 'टिकट श्रेणियाँ और मूल्य',
      tiersSectionHint: 'इस कार्यक्रम के लिए टिकट श्रेणियाँ और रुपये में मूल्य तय करें।',
      addTierButton: 'नई श्रेणी जोड़ें',
      removeTierButton: 'श्रेणी हटाएं',
      tierNamePlaceholder: 'श्रेणी का नाम (जैसे VIP लाउंज)',
      tierPriceLabel: 'मूल्य (₹)',
      tierDescPlaceholder: 'सुविधाएं / सीट विवरण (वैकल्पिक)',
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
      scanner: {
        pageTitle: 'गेट QR स्कैनर',
        pageSubtitle:
          'कैमरे से दर्शकों का एंट्री QR स्कैन करें, QR इमेज अपलोड करें, या पास आईडी दर्ज करें।',
        startCamera: 'कैमरा चालू करें',
        stopCamera: 'कैमरा बंद करें',
        uploadQrImage: 'QR इमेज अपलोड करें',
        manualPlaceholder: 'QR डेटा (STAGEPASS|...) या पास आईडी (PASS-...) दर्ज करें',
        verifyButton: 'पास सत्यापित करें',
        verifying: 'सत्यापन हो रहा है...',
        autoCheckInLabel: 'मान्य स्कैन पर तुरंत चेक-इन करें',
        checkInButton: 'प्रवेश दें और चेक-इन करें',
        checkingIn: 'चेक-इन हो रहा है...',
        cameraUnavailable:
          'कैमरा अनुमति नहीं मिली या कैमरा उपलब्ध नहीं है। QR इमेज अपलोड या पास आईडी का उपयोग करें।',
        cameraPermissionDenied:
          'कैमरा अनुमति अस्वीकार की गई है। ब्राउज़र साइट सेटिंग्स में कैमरा चालू करें, या QR इमेज अपलोड / पास आईडी का उपयोग करें।',
        cameraNotFound:
          'इस डिवाइस पर कोई कैमरा नहीं मिला। QR इमेज अपलोड या पास आईडी का उपयोग करें।',
        cameraInUse:
          'आपका कैमरा किसी अन्य ऐप या टैब में उपयोग हो रहा है। उसे बंद करके पुनः प्रयास करें।',
        cameraUnsupported:
          'लाइव कैमरा स्कैनिंग के लिए HTTPS और ब्राउज़र कैमरा समर्थन आवश्यक है। QR इमेज अपलोड या पास आईडी का उपयोग करें।',
        startingCamera: 'कैमरा शुरू हो रहा है...',
        qrNotDetectedInImage: 'चुनी गई इमेज में कोई QR कोड नहीं मिला।',
        recentScansHeading: 'हाल के गेट स्कैन',
        recentScansEmpty: 'सत्यापित और चेक-इन किए गए पास यहाँ दिखाई देंगे।',
        statusValid: 'मान्य पास',
        statusCheckedIn: 'चेक-इन पूर्ण',
        statusAlreadyCheckedIn: 'पहले से चेक-इन',
        statusCancelled: 'रद्द पास',
        statusInvalid: 'अमान्य पास',
      },
    },
    platformNumbers: {
      heading: 'आंकड़ों में हमारा मंच',
      demoNote: 'नोट: उदाहरण के लिए दिखाए गए डेमो आंकड़े।',
      ticketsBookedLabel: 'बुक किए गए टिकट',
      liveShowsLabel: 'आयोजित लाइव कार्यक्रम',
      partnerVenuesLabel: 'साझेदार आयोजन स्थल',
      citiesCoveredLabel: 'शामिल शहर',
    },
    blogs: {
      heading: 'ब्लॉग और कहानियाँ',
      subtitle: 'आयोजन स्थलों, साउंड टीम और नियमित दर्शकों के अनुभव।',
      readStory: 'कहानी पढ़ें',
      closeStory: 'बंद करें',
      stories: [
        {
          id: 'open-air-soundcheck-notes',
          category: 'संगीत कार्यक्रम',
          readTime: '3 मिनट पठन',
          author: 'मीरा देशमुख',
          publishedDate: '14 नवम्बर 2026',
          title: 'ओपन-एयर कॉन्सर्ट में साउंड डेस्क के पास की जगह क्यों बेहतर होती है',
          excerpt:
            'साउंड इंजीनियर बताती हैं कि शाम के साउंडचेक में स्पीकर कैसे सेट किए जाते हैं और सबसे साफ आवाज़ कहां मिलती है।',
          body: [
            'जियो वर्ल्ड गार्डन जैसे खुले मैदानों में सबसे आगे खड़े होने पर स्टेज मॉनिटर और बेस की आवाज़ हावी रहती है। अगर आप मंच से 25–30 मीटर पीछे मिक्सिंग कंसोल के पास बैठें, तो वही संतुलित आवाज़ सुनाई देती है जो साउंड इंजीनियर सेट करता है।',
            'शाम साढ़े पांच बजे के साउंडचेक में टीम हवा के रुख के हिसाब से स्पीकर मिलाती है। गेट खुलने के बाद कम से कम 30 मिनट पहले पहुंच जाएं ताकि आप बीच वाली कतार में अच्छी जगह चुन सकें।',
          ],
          imageUrl: '/src/assets/images/blog_soundcheck_console_1797074064666.jpg',
        },
        {
          id: 'conference-track-notes',
          category: 'सम्मेलन',
          readTime: '4 मिनट पठन',
          author: 'कार्तिक नायर',
          publishedDate: '28 नवम्बर 2026',
          title: 'एक दिन के टेक सम्मेलन की योजना थकान के बिना कैसे बनाएं',
          excerpt:
            'बेंगलुरु के नियमित प्रतिभागियों के अनुभव से जानें कि सही सत्र कैसे चुनें और नेटवर्किंग के लिए समय कैसे बचाएं।',
          body: [
            'सुबह 10 से शाम 5 बजे तक लगातार आठ सत्र सुनना अक्सर भारी पड़ जाता है। सुबह के दो मुख्य सत्र चुनना और दोपहर में प्रश्नोत्तर के लिए समय रखना ज़्यादा उपयोगी रहता है।',
            'अगर आपकी टीम साथ आई है, तो दोपहर के अलग-अलग ट्रैक में बंट जाएं और शाम को कॉफ़ी के दौरान नोट्स साझा करें।',
            'व्हाइटफील्ड स्थित केटीपीओ में सुबह 9:15 के बाद ट्रैफ़िक बढ़ जाता है, इसलिए बैज लेने के लिए आधे घंटे पहले पहुंचना बेहतर रहता है।',
            'साथ में एक हल्का जैकेट रखें क्योंकि सभागार के अंदर एसी काफी ठंडा रहता है।',
          ],
        },
        {
          id: 'juhu-evening-curtain-rise',
          category: 'नाट्य / थियेटर',
          readTime: '4 मिनट पठन',
          author: 'फ़रहान कुरैशी',
          publishedDate: '4 दिसम्बर 2026',
          title: 'पृथ्वी थियेटर की शाम: पर्दा उठने से पहले कैफ़े की चाय',
          excerpt:
            'जुहू में नाटक देखने का आधा मज़ा तीसरी घंटी बजने से पहले आंगन की ईंटों वाली दीवारों के पास ही शुरू हो जाता है।',
          body: [
            'पृथ्वी थियेटर में समय का सख्त पालन होता है। मंच दर्शकों के बिल्कुल करीब होने के कारण तीसरी घंटी के बाद दरवाज़े बंद कर दिए जाते हैं और देर से आने वालों को प्रवेश नहीं मिलता।',
            'नियमित दर्शक शो से एक घंटा पहले पहुंचकर बाहर बांस के नीचे ईरानी चाय और बन मस्का का आनंद लेते हैं, जहां कई बार कलाकार भी किताबों की दुकान के पास मिलते हैं।',
            'सौ से कम सीटों वाले इस हॉल में हर कोने से दृश्य साफ दिखता है, हालांकि दूसरी और तीसरी कतार से संवाद और रोशनी का असर सबसे करीब से महसूस होता है।',
          ],
          imageUrl: '/src/assets/images/blog_theatre_courtyard_1797074065449.jpg',
        },
      ],
    },
    footer: {
      tagline: 'भारत भर में संगीत, खेल, सम्मेलन और थियेटर कार्यक्रम।',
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
            'नाम, स्थान, श्रेणी, तारीख या बजट के अनुसार आगामी कार्यक्रम खोजें।',
        },
        {
          title: '02. टिकट श्रेणी और संख्या चुनें',
          detail:
            'कार्यक्रम खोलकर सिल्वर, गोल्ड या VIP चुनें, टिकट संख्या तय करें और कुल बिल देखें।',
        },
        {
          title: '03. अपना एंट्री QR पास पाएं',
          detail:
            'पुष्ट बुकिंग तुरंत मेरी बुकिंग में एंट्री QR कोड और शो से पहले रद्द करने के विकल्प के साथ दिखती है।',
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
        'टिकट जारी करने और प्रवेश सत्यापन के लिए आपका नाम, ईमेल और बुकिंग विवरण सहेजा जाता है।',
        'आपकी जानकारी का उपयोग केवल बुकिंग पुष्टि, एंट्री QR पास और सहायता के लिए किया जाता है।',
        'स्टेजपास दर्शकों की संपर्क जानकारी किसी तीसरे पक्ष या विज्ञापनदाता को नहीं बेचता।',
        'खाता बंद करने या बुकिंग रिकॉर्ड हटाने के लिए support@stagepass.in पर संपर्क करें।',
      ],
      reviewTitle: 'समीक्षा लिखें',
      reviewSubtitle: 'स्टेजपास पर टिकट बुकिंग और कार्यक्रम अनुभव के बारे में अपनी राय साझा करें।',
      reviewRatingLabel: 'आपकी रेटिंग',
      reviewNameLabel: 'आपका नाम',
      reviewCommentLabel: 'आपका अनुभव / सुझाव',
      reviewCommentPlaceholder: 'बताएं कि आपको क्या अच्छा लगा या हम क्या बेहतर कर सकते हैं...',
      reviewSubmitButton: 'समीक्षा सबमिट करें',
      reviewErrorEmpty: 'कृपया सबमिट करने से पहले अपनी समीक्षा लिखें।',
      reviewSuccessToast: 'धन्यवाद! आपकी समीक्षा सहेज ली गई है।',
      reviewSubmittedHeading: 'आपकी समीक्षा के लिए धन्यवाद!',
      reviewSubmittedBody: 'आपकी समीक्षा नीचे सहेजी गई है।',
      recentReviewsHeading: 'आपकी हाल की समीक्षाएं',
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
      MAPS_URL_INVALID: 'Google Maps लिंक https:// या http:// से शुरू होने वाला मान्य URL होना चाहिए।',
      TIERS_INVALID: 'कृपया 1 से 6 टिकट श्रेणियाँ तय करें।',
      TIER_NAME_INVALID: 'प्रत्येक टिकट श्रेणी का नाम 2 से 60 अक्षरों का होना चाहिए।',
      ADMIN_CANNOT_BOOK: 'एडमिन खाते से टिकट बुक नहीं किए जा सकते।',
      AUTH_PROVIDER_DISABLED:
        'प्रमाणीकरण कंसोल में ईमेल/पासवर्ड साइन-इन बंद है। कृपया ईमेल/पासवर्ड विकल्प चालू करें और पुनः प्रयास करें।',
      AUTH_PROVIDER_CONFIG_ERROR:
        'इस प्रोजेक्ट के लिए प्रमाणीकरण कॉन्फ़िगर नहीं है। अपने प्रमाणीकरण कंसोल में ईमेल/पासवर्ड साइन-इन चालू करें।',
      FIRESTORE_PERMISSION_DENIED:
        'डेटाबेस अनुमति अस्वीकृत हुई। कृपया अपडेट किए गए डेटाबेस सुरक्षा नियम डिप्लॉय करें और पुनः प्रयास करें।',
      API_UNAVAILABLE:
        'बैकएंड API सर्वर से संपर्क नहीं हो पा रहा है। कृपया सुनिश्चित करें कि सर्वर चल रहा है।',
      USER_DISABLED: 'यह खाता बंद कर दिया गया है।',
      TOO_MANY_ATTEMPTS: 'बहुत अधिक असफल प्रयास। कृपया कुछ क्षण बाद पुनः प्रयास करें।',
      AUTH_SERVICE_UNREACHABLE: 'प्रमाणीकरण सेवा से संपर्क नहीं हो पा रहा है। कृपया पुनः प्रयास करें।',
      AUTH_PROVIDER_ERROR: 'प्रमाणीकरण अनुरोध विफल रहा। कृपया पुनः प्रयास करें।',
      INTERNAL_ERROR: 'कुछ गड़बड़ हो गई। कृपया पुनः प्रयास करें।',
    },
  },
};
