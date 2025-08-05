# Create test_real_blockchain.py in your project root
from forensic.blockchain_utils import BlockchainUploader

def test_real_blockchain():
    print("🔗 Testing REAL Blockchain Connection...")
    print("=" * 60)
    
    uploader = BlockchainUploader()
    
    # Test connection
    info = uploader.get_blockchain_info()
    print(f"🌐 Blockchain Type: {info.get('blockchain_type', 'Unknown')}")
    print(f"🔌 Connected: {info.get('connected', False)}")
    print(f"📦 Latest Block: {info.get('latest_block', 0)}")
    print(f"🆔 Chain ID: {info.get('chain_id', 0)}")
    print(f"📊 Total Evidence: {info.get('total_evidence', 0)}")
    print(f"📝 Contract: {info.get('contract_address', 'N/A')}")
    print(f"👤 Account: {info.get('account_address', 'N/A')}")
    
    if info.get('connected'):
        print("\n🚀 Testing evidence upload...")
        result = uploader.store_evidence_hash(
            "test_case_123",
            "test_evidence_456", 
            "QmTestIPFSHashForRealBlockchain123ABC",
            "Test Real Blockchain Evidence"
        )
        
        if result['success']:
            print(f"✅ Evidence stored on REAL blockchain!")
            print(f"📝 Transaction Hash: {result['tx_hash']}")
            print(f"📦 Block Number: {result['block_number']}")
            print(f"⛽ Gas Used: {result['gas_used']}")
            print(f"🔗 View on Etherscan: https://sepolia.etherscan.io/tx/{result['tx_hash']}")
        else:
            print(f"❌ Upload failed: {result['error']}")
    else:
        print(f"❌ Connection failed: {info.get('error', 'Unknown error')}")
    
    print("=" * 60)

if __name__ == "__main__":
    test_real_blockchain()