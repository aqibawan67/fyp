# Create forensic/services.py
from .models import ForensicEvidence, BlockchainEvidence
from .utils import NFTStorageUploader

class EvidenceUploadService:
    
    @staticmethod
    def upload_evidence_complete_flow(evidence_id):
        """
        Complete flow: NFT Storage -> Blockchain
        Takes existing ForensicEvidence and processes it
        """
        try:
            evidence = ForensicEvidence.objects.get(id=evidence_id)
            
            if not evidence.video:
                return {
                    'success': False,
                    'error': 'No video file found'
                }
            
            # Step 1: Upload to NFT.Storage
            uploader = NFTStorageUploader()
            evidence.video.seek(0)
            file_content = evidence.video.read()
            filename = evidence.video.name
            
            nft_result = uploader.upload_file(file_content, filename)
            
            if not nft_result['success']:
                return {
                    'success': False,
                    'error': f"NFT Storage failed: {nft_result['error']}"
                }
            
            # Update evidence with IPFS hash
            evidence.hash_value = nft_result['hash']
            evidence.save()
            
            # Step 2: Create blockchain record
            blockchain_record = BlockchainEvidence.objects.create(
                evidence=evidence,
                ipfs_hash=nft_result['hash']
            )
            
            # Step 3: Upload to blockchain
            blockchain_success = blockchain_record.upload_to_blockchain()
            
            return {
                'success': True,
                'evidence_id': str(evidence.id),
                'ipfs_hash': nft_result['hash'],
                'ipfs_url': nft_result['url'],
                'blockchain_record_id': str(blockchain_record.id),
                'blockchain_tx': blockchain_record.blockchain_tx_hash,
                'blockchain_status': blockchain_record.blockchain_status,
                'blockchain_url': blockchain_record.get_blockchain_url()
            }
            
        except ForensicEvidence.DoesNotExist:
            return {
                'success': False,
                'error': 'Evidence not found'
            }
        except Exception as e:
            return {
                'success': False,
                'error': str(e)
            }