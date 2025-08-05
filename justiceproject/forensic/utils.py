# Create forensic/utils.py
import requests
from django.conf import settings
import json

class NFTStorageUploader:
    def __init__(self):
        self.api_key = settings.NFT_STORAGE_API_KEY
        self.upload_url = "https://api.nft.storage/upload"
        
    def upload_file(self, file_content, filename):
        """Upload file to NFT.Storage and return IPFS hash"""
        try:
            headers = {
                'Authorization': f'Bearer {self.api_key}',
            }
            
            files = {
                'file': (filename, file_content)
            }
            
            response = requests.post(self.upload_url, headers=headers, files=files)
            
            if response.status_code == 200:
                result = response.json()
                return {
                    'success': True,
                    'hash': result['value']['cid'],  # IPFS hash
                    'url': f"https://ipfs.io/ipfs/{result['value']['cid']}"
                }
            else:
                return {
                    'success': False,
                    'error': f"Upload failed: {response.text}"
                }
                
        except Exception as e:
            return {
                'success': False,
                'error': str(e)
            }