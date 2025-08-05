from django.conf import settings
from web3 import Web3
import time

class BlockchainUploader:
    def __init__(self):
        # Check if we should use mock blockchain
        self.use_mock = getattr(settings, 'USE_MOCK_BLOCKCHAIN', False)
        
        if not self.use_mock:
            # 🦊 METAMASK ETHEREUM SETUP with fallback RPC endpoints
            self.rpc_urls = [
                settings.BLOCKCHAIN_RPC_URL,
                "https://rpc.sepolia.org",
                "https://ethereum-sepolia.publicnode.com",
                "https://rpc2.sepolia.org",
                "https://sepolia.gateway.tenderly.co"
            ]
            
            self.contract_address = settings.CONTRACT_ADDRESS
            self.contract_abi = settings.CONTRACT_ABI
            self.private_key = settings.PRIVATE_KEY
            self.account_address = settings.ACCOUNT_ADDRESS
            
            # Try to connect with fallback RPC URLs
            self.w3 = self._connect_with_fallback()
            
            if self.w3 and self.w3.is_connected():
                # Load contract
                self.contract = self.w3.eth.contract(
                    address=self.contract_address,
                    abi=self.contract_abi
                )
                print("🦊 Using MetaMask Ethereum Network")
                print(f"📝 Contract Address: {self.contract_address}")
                print(f"👤 Account: {self.account_address}")
                print(f"🔗 RPC Connected: {self.current_rpc}")
                
                # Check available functions
                self._check_available_functions()
            else:
                print("❌ Failed to connect to Ethereum network")
                self.contract = None
        else:
            print("🏠 Using Mock Blockchain")
    
    def _connect_with_fallback(self):
        """Try multiple RPC URLs until one works"""
        for rpc_url in self.rpc_urls:
            try:
                print(f"🔍 Trying Ethereum RPC: {rpc_url}")
                
                # Add timeout and better error handling
                w3 = Web3(Web3.HTTPProvider(
                    rpc_url,
                    request_kwargs={'timeout': 30}
                ))
                
                # Test connection with a simple call
                if w3.is_connected():
                    latest_block = w3.eth.block_number
                    chain_id = w3.eth.chain_id
                    
                    # Verify it's Sepolia testnet (chain ID 11155111)
                    if chain_id == 11155111:
                        print(f"✅ Connected to Sepolia! Block: {latest_block}")
                        self.current_rpc = rpc_url
                        return w3
                    else:
                        print(f"⚠️ Wrong network. Chain ID: {chain_id} (expected 11155111)")
                else:
                    print(f"❌ Connection failed: {rpc_url}")
                    
            except Exception as e:
                print(f"❌ Error with {rpc_url}: {str(e)[:100]}")
                continue
        
        print("❌ All Ethereum RPC endpoints failed")
        return None
    
    def _check_available_functions(self):
        """Check which functions are available in the deployed contract"""
        try:
            # Get function names from ABI
            available_functions = []
            for item in self.contract_abi:
                if item.get('type') == 'function':
                    func_name = item.get('name', '')
                    if func_name:
                        available_functions.append(func_name)
            
            print(f"📋 Contract functions: {available_functions}")
            
            # Check for ALL functions
            self.has_upload_evidence = 'uploadEvidence' in available_functions
            self.has_get_evidence = 'getEvidence' in available_functions
            self.has_evidence_count = 'evidenceCount' in available_functions
            self.has_get_evidence_count = 'getEvidenceCount' in available_functions
            self.has_evidences_mapping = 'evidences' in available_functions
            self.has_evidence_exists = 'evidenceExists' in available_functions
            self.has_get_evidence_cid = 'getEvidenceCID' in available_functions
            self.has_get_latest_evidence = 'getLatestEvidence' in available_functions
            self.has_get_evidence_by_uploader = 'getEvidenceByUploader' in available_functions
            
            print(f"✅ All functions detected: {len(available_functions)} total")
            
        except Exception as e:
            print(f"⚠️ Error checking functions: {e}")
            # Set defaults (assuming all functions exist)
            self.has_upload_evidence = True
            self.has_get_evidence = True
            self.has_evidence_count = True
            self.has_get_evidence_count = True
            self.has_evidences_mapping = True
            self.has_evidence_exists = True
            self.has_get_evidence_cid = True
            self.has_get_latest_evidence = True
            self.has_get_evidence_by_uploader = True
    
    def store_evidence_hash(self, case_id, evidence_id, ipfs_hash, evidence_type):
        """Store evidence hash on Ethereum blockchain via MetaMask"""
        
        if self.use_mock:
            return {
                'success': True,
                'tx_hash': f'0xmock{int(time.time())}',
                'block_number': 12345,
                'gas_used': 50000
            }
        
        if not self.w3 or not self.w3.is_connected():
            return {
                'success': False,
                'error': 'Not connected to Ethereum network'
            }
        
        try:
            print(f"🦊 Uploading to Ethereum via MetaMask: {ipfs_hash}")
            
            # Check account balance
            balance = self.w3.eth.get_balance(self.account_address)
            balance_eth = self.w3.from_wei(balance, 'ether')
            print(f"💰 Account balance: {balance_eth:.6f} ETH")
            
            if balance == 0:
                return {
                    'success': False,
                    'error': 'Insufficient ETH balance. Please add Sepolia ETH to your MetaMask wallet.'
                }
            
            # Get current nonce
            nonce = self.w3.eth.get_transaction_count(self.account_address)
            print(f"📊 Current nonce: {nonce}")
            
            # Get current gas price
            try:
                gas_price = self.w3.eth.gas_price
                gas_price_gwei = self.w3.from_wei(gas_price, 'gwei')
                print(f"⛽ Current gas price: {gas_price_gwei:.2f} gwei")
                
                # Use higher gas price for faster confirmation
                adjusted_gas_price = int(gas_price * 1.2)  # 20% higher
                
            except Exception as gas_error:
                print(f"⚠️ Gas price error: {gas_error}")
                adjusted_gas_price = self.w3.to_wei('25', 'gwei')  # Fallback
                print(f"⛽ Using fallback gas price: 25 gwei")
            
            # Estimate gas
            try:
                estimated_gas = self.contract.functions.uploadEvidence(ipfs_hash).estimate_gas({
                    'from': self.account_address
                })
                # Add 20% buffer
                gas_limit = int(estimated_gas * 1.2)
                print(f"⛽ Estimated gas: {estimated_gas}, using: {gas_limit}")
                
            except Exception as gas_est_error:
                print(f"⚠️ Gas estimation failed: {gas_est_error}")
                gas_limit = 300000  # Safe fallback
                print(f"⛽ Using fallback gas limit: {gas_limit}")
            
            # Build transaction
            transaction = self.contract.functions.uploadEvidence(
                ipfs_hash
            ).build_transaction({
                'from': self.account_address,
                'nonce': nonce,
                'gas': gas_limit,
                'gasPrice': adjusted_gas_price,
            })
            
            print(f"💰 Transaction built. Gas limit: {gas_limit}")
            
            # Sign transaction with MetaMask private key
            signed_txn = self.w3.eth.account.sign_transaction(transaction, self.private_key)
            
            # Send transaction
            tx_hash = self.w3.eth.send_raw_transaction(signed_txn.rawTransaction)
            tx_hash_hex = tx_hash.hex()
            print(f"📤 Transaction sent: {tx_hash_hex}")
            
            # Wait for confirmation
            print("⏳ Waiting for Ethereum confirmation...")
            receipt = self.w3.eth.wait_for_transaction_receipt(tx_hash, timeout=180)
            print(f"✅ Transaction confirmed in block: {receipt.blockNumber}")
            
            # Get the evidence ID from the event logs
            evidence_id = None
            if receipt.logs:
                for log in receipt.logs:
                    try:
                        decoded_log = self.contract.events.EvidenceUploaded().processLog(log)
                        evidence_id = decoded_log['args']['id']
                        print(f"📊 Evidence ID on blockchain: {evidence_id}")
                        break
                    except Exception as log_error:
                        continue
            
            return {
                'success': True,
                'tx_hash': receipt.transactionHash.hex(),
                'block_number': receipt.blockNumber,
                'gas_used': receipt.gasUsed,
                'evidence_id': evidence_id,
                'etherscan_url': f"https://sepolia.etherscan.io/tx/{receipt.transactionHash.hex()}"
            }
            
        except Exception as e:
            error_message = str(e)
            print(f"❌ Ethereum upload failed: {error_message}")
            
            # Provide helpful error messages
            if "insufficient funds" in error_message.lower():
                error_message = "Insufficient ETH for gas fees. Please add Sepolia ETH to your MetaMask wallet."
            elif "nonce too low" in error_message.lower():
                error_message = "Transaction nonce issue. Please try again."
            elif "gas" in error_message.lower():
                error_message = "Gas estimation failed. The contract might be reverted."
            
            return {
                'success': False,
                'error': error_message
            }
    
    def get_evidence_from_blockchain(self, evidence_id_number):
        """Retrieve evidence hash from Ethereum blockchain"""
        
        if self.use_mock:
            return {
                'success': True,
                'ipfs_hash': 'QmMockHash123',
                'uploader': self.account_address,
                'timestamp': int(time.time())
            }
        
        if not self.w3 or not self.w3.is_connected():
            return {'success': False, 'error': 'Not connected to Ethereum network'}
        
        try:
            # Convert to integer
            evidence_num = int(evidence_id_number) if str(evidence_id_number).isdigit() else 0
            
            # Call getEvidence function
            result = self.contract.functions.getEvidence(evidence_num).call()
            
            return {
                'success': True,
                'ipfs_hash': result[0],  # CID
                'uploader': result[1],   # Address
                'timestamp': result[2]   # Timestamp
            }
        except Exception as e:
            print(f"❌ Error retrieving evidence: {str(e)}")
            return {
                'success': False,
                'error': str(e)
            }
    
    def get_evidence_count(self):
        """Get total number of evidence records on Ethereum blockchain"""
        
        if self.use_mock:
            return 5
        
        if not self.w3 or not self.w3.is_connected():
            return 0
        
        try:
            if self.has_evidence_count:
                count = self.contract.functions.evidenceCount().call()
            elif self.has_get_evidence_count:
                count = self.contract.functions.getEvidenceCount().call()
            else:
                return 0
                
            print(f"📊 Total evidence on Ethereum: {count}")
            return count
                
        except Exception as e:
            print(f"❌ Error getting evidence count: {str(e)}")
            return 0
    
    def get_latest_evidence(self):
        """Get the latest evidence from Ethereum blockchain"""
        
        if self.use_mock:
            return {
                'success': True,
                'id': 0,
                'ipfs_hash': 'QmMockLatest123',
                'uploader': self.account_address,
                'timestamp': int(time.time())
            }
        
        if not self.w3 or not self.w3.is_connected():
            return {'success': False, 'error': 'Not connected to Ethereum network'}
        
        try:
            if not self.has_get_latest_evidence:
                return {'success': False, 'error': 'getLatestEvidence function not available'}
            
            result = self.contract.functions.getLatestEvidence().call()
            
            return {
                'success': True,
                'id': result[0],
                'ipfs_hash': result[1],
                'uploader': result[2],
                'timestamp': result[3]
            }
        except Exception as e:
            print(f"❌ Error getting latest evidence: {str(e)}")
            return {
                'success': False,
                'error': str(e)
            }
    
    def get_evidence_by_uploader(self, uploader_address):
        """Get all evidence IDs uploaded by a specific address"""
        
        if self.use_mock:
            return {
                'success': True,
                'evidence_ids': [0, 1, 2]
            }
        
        if not self.w3 or not self.w3.is_connected():
            return {'success': False, 'error': 'Not connected to Ethereum network'}
        
        try:
            if not self.has_get_evidence_by_uploader:
                return {'success': False, 'error': 'getEvidenceByUploader function not available'}
            
            result = self.contract.functions.getEvidenceByUploader(uploader_address).call()
            
            return {
                'success': True,
                'evidence_ids': list(result)
            }
        except Exception as e:
            print(f"❌ Error getting evidence by uploader: {str(e)}")
            return {
                'success': False,
                'error': str(e)
            }
    
    def evidence_exists(self, evidence_id):
        """Check if evidence exists on Ethereum blockchain"""
        
        if self.use_mock:
            return True
        
        if not self.w3 or not self.w3.is_connected():
            return False
        
        try:
            if not self.has_evidence_exists:
                count = self.get_evidence_count()
                return evidence_id < count
            
            return self.contract.functions.evidenceExists(evidence_id).call()
        except Exception as e:
            print(f"❌ Error checking evidence existence: {str(e)}")
            return False
    
    def get_blockchain_info(self):
        """Get comprehensive Ethereum blockchain connection info"""
        
        if self.use_mock:
            return {
                'connected': True,
                'blockchain_type': 'Mock',
                'latest_block': 12345,
                'chain_id': 1337,
                'network_name': 'Mock Network',
                'total_evidence': 5,
                'contract_address': 'Mock Contract',
                'account_address': 'Mock Account'
            }
        
        if not self.w3:
            return {
                'connected': False,
                'blockchain_type': 'Ethereum',
                'error': 'Failed to initialize Web3 connection',
                'network_name': 'Sepolia Testnet'
            }
        
        try:
            is_connected = self.w3.is_connected()
            
            if not is_connected:
                return {
                    'connected': False,
                    'blockchain_type': 'Ethereum',
                    'error': 'Web3 connection failed',
                    'network_name': 'Sepolia Testnet',
                    'contract_address': self.contract_address,
                    'rpc_url': getattr(self, 'current_rpc', 'Unknown')
                }
            
            # Get account balance
            balance = self.w3.eth.get_balance(self.account_address)
            balance_eth = self.w3.from_wei(balance, 'ether')
            
            # Get evidence count
            evidence_count = self.get_evidence_count()
            
            # Get latest evidence
            latest_evidence = self.get_latest_evidence()
            
            # Get user's evidence
            user_evidence = self.get_evidence_by_uploader(self.account_address)
            
            # Get available functions
            available_functions = []
            for item in self.contract_abi:
                if item.get('type') == 'function':
                    func_name = item.get('name', '')
                    if func_name:
                        available_functions.append(func_name)
            
            return {
                'connected': True,
                'blockchain_type': 'Ethereum',
                'network_name': 'Sepolia Testnet',
                'latest_block': self.w3.eth.block_number,
                'chain_id': self.w3.eth.chain_id,
                'total_evidence': evidence_count,
                'contract_address': self.contract_address,
                'account_address': self.account_address,
                'account_balance_eth': float(balance_eth),
                'rpc_url': getattr(self, 'current_rpc', 'Unknown'),
                'status': 'Connected',
                'available_functions': available_functions,
                
                # Enhanced features
                'latest_evidence': latest_evidence,
                'user_evidence_count': len(user_evidence.get('evidence_ids', [])) if user_evidence.get('success') else 0,
                'contract_features': {
                    'uploadEvidence': self.has_upload_evidence,
                    'getEvidence': self.has_get_evidence,
                    'evidenceCount': self.has_evidence_count,
                    'getEvidenceCount': self.has_get_evidence_count,
                    'evidenceExists': self.has_evidence_exists,
                    'getLatestEvidence': self.has_get_latest_evidence,
                    'getEvidenceByUploader': self.has_get_evidence_by_uploader
                }
            }
            
        except Exception as e:
            return {
                'connected': False,
                'blockchain_type': 'Ethereum',
                'error': f'Cannot connect to Ethereum: {str(e)}',
                'network_name': 'Sepolia Testnet',
                'contract_address': self.contract_address,
                'rpc_url': getattr(self, 'current_rpc', 'Unknown')
            }