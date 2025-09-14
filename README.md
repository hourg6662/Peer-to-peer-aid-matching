# 🌍 Peer-to-Peer Aid Matching Platform

Welcome to a decentralized platform that connects donors directly with beneficiaries using the Stacks blockchain! This project empowers individuals and organizations to provide aid transparently, ensuring funds and resources reach those in need without intermediaries.

## ✨ Features

- **Direct Matching**: Donors and beneficiaries create profiles and are matched based on aid requests and offerings.
- **Transparent Fund Tracking**: All transactions are recorded on the blockchain for immutable transparency.
- **Secure Escrow**: Funds are held in escrow until aid delivery is confirmed by both parties.
- **Reputation System**: Donors and beneficiaries earn reputation scores based on successful aid exchanges.
- **Dispute Resolution**: A decentralized voting mechanism resolves disputes fairly.
- **Global Accessibility**: Anyone with a Stacks wallet can participate, fostering inclusivity.
- **Multi-Token Support**: Supports STX and other SIP-10 tokens for donations.
- **Immutable Aid Records**: Maintains a permanent record of all aid requests and fulfillments.

## 🛠 How It Works

### For Donors
1. Register a donor profile with your preferences (e.g., types of aid you can provide).
2. Browse or get matched with verified aid requests from beneficiaries.
3. Pledge funds or resources via the escrow contract.
4. Confirm delivery to release funds or initiate a dispute if needed.
5. Earn reputation points for successful aid deliveries.

### For Beneficiaries
1. Register a beneficiary profile and submit a verified aid request (e.g., medical, educational, or disaster relief).
2. Get matched with donors offering relevant aid.
3. Confirm receipt of aid to release escrowed funds to yourself.
4. Earn reputation points for honest participation.

### For Verifiers
- Use the platform to verify aid requests (e.g., check documentation or proof of need).
- Participate in dispute resolution by voting on contested cases.
- Access immutable records to audit aid distribution.

## 📜 Smart Contracts

This project uses **8 Clarity smart contracts** to power the platform:

1. **ProfileRegistry**: Manages donor and beneficiary profiles, storing details like name, preferences, and reputation scores.
2. **AidRequest**: Allows beneficiaries to create and manage aid requests with details like amount, category, and supporting documents.
3. **MatchingEngine**: Matches donors with beneficiaries based on preferences, location, and aid type.
4. **Escrow**: Holds funds or tokens in escrow until aid delivery is confirmed by both parties.
5. **ReputationSystem**: Tracks reputation scores for donors and beneficiaries based on successful transactions.
6. **DisputeResolution**: Enables community-driven dispute resolution through voting by verified participants.
7. **TokenManager**: Handles STX and SIP-10 token transactions for donations and escrow.
8. **AuditTrail**: Maintains an immutable log of all aid requests, matches, and transactions for transparency.

## 🚀 Getting Started

### Prerequisites
- Stacks Wallet (for interacting with the blockchain)
- Clarity development environment (e.g., Clarinet)
- Node.js and npm for local testing
- Basic understanding of Stacks and Clarity

### Installation
1. Clone the repository:
   ```bash
   git clone https://github.com/your-repo/peer-to-peer-aid-matching.git
   ```
2. Install dependencies:
   ```bash
   cd peer-to-peer-aid-matching
   npm install
   ```
3. Set up Clarinet for local development:
   ```bash
   clarinet integrate
   ```
4. Deploy smart contracts to the Stacks testnet:
   ```bash
   clarinet deploy --testnet
   ```

### Usage
- **Register a Profile**: Call `ProfileRegistry::register-profile` with your details.
- **Create an Aid Request**: Use `AidRequest::create-request` to submit an aid request with a description and proof.
- **Pledge Aid**: Donors call `Escrow::pledge-funds` to commit funds to a specific request.
- **Confirm Delivery**: Both parties call `Escrow::confirm-delivery` to release funds.
- **Resolve Disputes**: Use `DisputeResolution::vote-on-dispute` to participate in resolving conflicts.
- **Check Records**: Query `AuditTrail::get-transaction` to view the history of any aid exchange.

## 🧪 Testing
Run unit tests for all smart contracts:
```bash
clarinet test
```

## 📚 Example Workflow
1. Alice, a beneficiary, registers and submits an aid request for $100 in medical supplies.
2. Bob, a donor, is matched with Alice’s request and pledges 100 STX via the escrow contract.
3. Alice receives the supplies and confirms delivery, releasing the funds to herself.
4. Both Alice and Bob earn reputation points.
5. If Alice doesn’t receive the supplies, she initiates a dispute, and verified users vote to resolve it.
6. All actions are logged in the `AuditTrail` contract for transparency.

## 🌟 Why This Matters
- **Transparency**: Blockchain ensures every transaction is verifiable and tamper-proof.
- **Efficiency**: Eliminates middlemen, reducing costs and delays.
- **Trust**: Reputation and dispute systems foster accountability.
- **Inclusivity**: Empowers underserved communities to access aid directly.

## 📝 License
MIT License - feel free to fork and contribute!

This platform solves real-world problems by enabling direct, transparent, and secure aid distribution, leveraging the power of the Stacks blockchain and Clarity smart contracts.